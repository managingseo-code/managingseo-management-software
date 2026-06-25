import { useState } from "react";
import { Form, useLoaderData, useNavigation, redirect } from "react-router";
import { requireAuth } from "~/lib/auth.server";
import { getTask, updateTask, updateTaskStatus, getAllMembers, saveBenchmark } from "~/lib/firestore.server";
import { Card, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Textarea } from "~/components/ui/input";
import { STATUS_COLORS, PRIORITY_COLORS, formatDate } from "~/lib/utils";
import type { Route } from "./+types/tasks.$id";

export function meta() {
  return [{ title: "Task Detail — WorkFlow AI" }];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireAuth(request);
  const task = await getTask(params.id!);
  if (!task) throw new Response("Not found", { status: 404 });
  const members = await getAllMembers();
  return { user, task, members, taskId: params.id! };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireAuth(request);
  const formData = await request.formData();
  const intent = formData.get("intent") as string;
  const task = await getTask(params.id!);
  if (!task) throw new Response("Not found", { status: 404 });
  const t = task as any;

  if (intent === "update-status") {
    const newStatus = formData.get("status") as string;
    await updateTaskStatus(params.id!, t.status, newStatus, t.projectId);
  }

  if (intent === "submit-deliverable") {
    const deliverable = formData.get("deliverable") as string;
    await updateTask(params.id!, { deliverable });
    await updateTaskStatus(params.id!, t.status, "in_review", t.projectId);
  }

  if (intent === "toggle-step") {
    const stepIndex = parseInt(formData.get("stepIndex") as string);
    const steps = [...(t.steps || [])];
    if (steps[stepIndex]) {
      steps[stepIndex].done = !steps[stepIndex].done;
      await updateTask(params.id!, { steps });
    }
  }

  if (intent === "save-benchmark") {
    await updateTask(params.id!, {
      "benchmark.process": formData.get("process") as string,
      "benchmark.estimatedHours": parseFloat(formData.get("estimatedHours") as string || "0"),
    });
  }

  if (intent === "update-actual-hours") {
    const actualHours = parseFloat(formData.get("actualHours") as string || "0");
    await updateTask(params.id!, { "benchmark.actualHours": actualHours });

    if (t.status === "completed") {
      await saveBenchmark({
        taskId: params.id!,
        projectId: t.projectId,
        taskTitle: t.title,
        process: t.benchmark?.process || "",
        estimatedHours: t.benchmark?.estimatedHours || 0,
        actualHours,
        tags: t.tags || [],
      });
    }
  }

  if (intent === "ai-verify") {
    const res = await fetch(new URL("/api/ai-verify", request.url).toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: params.id! }),
    });
    if (res.ok) {
      const result = await res.json();
      const newStatus = result.status === "approved" ? "completed" : "rejected";
      await updateTask(params.id!, {
        aiVerification: {
          status: result.status,
          score: result.score,
          feedback: result.feedback,
          checkedAt: new Date(),
        },
      });
      await updateTaskStatus(params.id!, "in_review", newStatus, t.projectId);
    }
  }

  return null;
}

export default function TaskDetail() {
  const { user, task, members, taskId } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const t = task as any;
  const assignee = (members as any[]).find((m) => m.id === t.assigneeId);

  const statusTransitions: Record<string, string[]> = {
    pending: ["in_progress"],
    in_progress: ["in_review"],
    in_review: [],
    completed: [],
    rejected: ["in_progress"],
  };
  const allowedNext = statusTransitions[t.status] || [];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <a href={`/projects/${t.projectId}`} className="text-sm text-gray-500 hover:text-gray-700">
          &larr; Back to Project
        </a>
      </div>

      <Card className="mb-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-xl font-bold text-gray-900">{t.title}</h1>
              {t.createdByAI && <Badge className="bg-purple-100 text-purple-700">AI Created</Badge>}
            </div>
            <p className="text-gray-600">{t.description}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge className={STATUS_COLORS[t.status]}>{t.status.replace("_", " ")}</Badge>
            <Badge className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-100">
          <div>
            <p className="text-xs text-gray-500">Assigned To</p>
            <p className="text-sm font-medium text-gray-900">{assignee?.displayName || "Unassigned"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Deadline</p>
            <p className="text-sm font-medium text-gray-900">{formatDate(t.deadline)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Created</p>
            <p className="text-sm font-medium text-gray-900">{formatDate(t.createdAt)}</p>
          </div>
        </div>

        {allowedNext.length > 0 && (
          <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
            {allowedNext.map((status) => (
              <Form method="post" key={status}>
                <input type="hidden" name="intent" value="update-status" />
                <input type="hidden" name="status" value={status} />
                <Button size="sm">
                  Move to {status.replace("_", " ")}
                </Button>
              </Form>
            ))}
          </div>
        )}
      </Card>

      {/* Steps Checklist */}
      {t.steps?.length > 0 && (
        <Card className="mb-6">
          <CardTitle>Steps Checklist</CardTitle>
          <div className="mt-3 space-y-2">
            {t.steps.map((step: any, i: number) => (
              <Form method="post" key={i} className="flex items-center gap-2">
                <input type="hidden" name="intent" value="toggle-step" />
                <input type="hidden" name="stepIndex" value={i} />
                <button type="submit" className="flex items-center gap-2 text-left w-full p-2 rounded hover:bg-gray-50">
                  <span className={`w-5 h-5 rounded border flex items-center justify-center text-xs ${step.done ? "bg-green-500 border-green-500 text-white" : "border-gray-300"}`}>
                    {step.done && "✓"}
                  </span>
                  <span className={step.done ? "line-through text-gray-400" : "text-gray-700"}>
                    {step.text}
                  </span>
                </button>
              </Form>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {t.steps.filter((s: any) => s.done).length}/{t.steps.length} completed
          </p>
        </Card>
      )}

      {/* Benchmark */}
      <Card className="mb-6">
        <CardTitle>Benchmark & Process</CardTitle>
        <Form method="post" className="mt-3 space-y-3">
          <input type="hidden" name="intent" value="save-benchmark" />
          <Textarea
            name="process"
            label="Process Documentation"
            defaultValue={t.benchmark?.process || ""}
            placeholder="Document the steps and process for this task type..."
            rows={3}
          />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Estimated Hours</label>
              <input
                type="number"
                name="estimatedHours"
                step="0.5"
                defaultValue={t.benchmark?.estimatedHours || ""}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">Actual Hours</p>
              <p className="mt-1 text-sm text-gray-500">{t.benchmark?.actualHours ?? "Not recorded"}</p>
            </div>
          </div>
          <Button type="submit" size="sm" variant="secondary">Save Benchmark</Button>
        </Form>
      </Card>

      {/* Submit Deliverable */}
      {(t.status === "in_progress" || t.status === "rejected") && t.assigneeId === user.uid && (
        <Card className="mb-6">
          <CardTitle>Submit Deliverable</CardTitle>
          <Form method="post" className="mt-3 space-y-3">
            <input type="hidden" name="intent" value="submit-deliverable" />
            <Textarea
              name="deliverable"
              defaultValue={t.deliverable || ""}
              placeholder="Paste your deliverable, link, or describe what was completed..."
              rows={4}
            />
            <Button type="submit">Submit for AI Review</Button>
          </Form>
        </Card>
      )}

      {/* AI Verification */}
      {t.status === "in_review" && user.role === "owner" && (
        <Card className="mb-6">
          <CardTitle>AI Verification</CardTitle>
          <p className="text-sm text-gray-500 mt-1 mb-3">
            Let AI check the deliverable against the task checklist.
          </p>
          <Form method="post">
            <input type="hidden" name="intent" value="ai-verify" />
            <Button>Run AI Verification</Button>
          </Form>
        </Card>
      )}

      {/* AI Verification Result */}
      {t.aiVerification?.status && (
        <Card className="mb-6">
          <CardTitle>AI Verification Result</CardTitle>
          <div className="mt-3">
            <div className="flex items-center gap-3 mb-3">
              <Badge className={t.aiVerification.status === "approved" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                {t.aiVerification.status.toUpperCase()}
              </Badge>
              <span className="text-sm font-medium">Score: {t.aiVerification.score}/100</span>
            </div>
            <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{t.aiVerification.feedback}</p>
          </div>
        </Card>
      )}

      {/* Record Actual Hours (on completion) */}
      {t.status === "completed" && t.benchmark?.actualHours == null && (
        <Card className="mb-6">
          <CardTitle>Record Actual Hours</CardTitle>
          <Form method="post" className="mt-3 flex items-end gap-3">
            <input type="hidden" name="intent" value="update-actual-hours" />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hours spent</label>
              <input
                type="number"
                name="actualHours"
                step="0.5"
                className="block w-32 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <Button type="submit" size="sm">Save</Button>
          </Form>
        </Card>
      )}
    </div>
  );
}
