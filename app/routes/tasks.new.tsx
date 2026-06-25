import { useState } from "react";
import { Form, redirect, useLoaderData, useNavigation, useSearchParams } from "react-router";
import { requireAuth } from "~/lib/auth.server";
import { createTask, getProjectsForUser, getAllMembers } from "~/lib/firestore.server";
import { Card, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Input, Textarea, Select } from "~/components/ui/input";
import type { Route } from "./+types/tasks.new";

export function meta() {
  return [{ title: "New Task — WorkFlow AI" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireAuth(request);
  const projects = await getProjectsForUser(user.uid, user.role);
  const members = await getAllMembers();
  return { user, projects, members };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireAuth(request);
  const formData = await request.formData();

  const stepsRaw = formData.get("steps") as string;
  const steps = stepsRaw
    ? stepsRaw.split("\n").filter(Boolean).map((text) => ({ text: text.trim(), done: false }))
    : [];

  const taskId = await createTask({
    projectId: formData.get("projectId") as string,
    title: formData.get("title") as string,
    description: formData.get("description") as string,
    assigneeId: formData.get("assigneeId") as string,
    createdBy: user.uid,
    priority: formData.get("priority") as string,
    deadline: (formData.get("deadline") as string) || null,
    steps,
    createdByAI: formData.get("createdByAI") === "true",
    benchmark: {
      process: (formData.get("benchmarkProcess") as string) || "",
      estimatedHours: parseFloat((formData.get("estimatedHours") as string) || "0"),
      actualHours: null,
      suggestedByAI: formData.get("createdByAI") === "true",
    },
    tags: ((formData.get("tags") as string) || "").split(",").map((t) => t.trim()).filter(Boolean),
  });

  const projectId = formData.get("projectId") as string;
  return redirect(`/projects/${projectId}`);
}

export default function NewTask() {
  const { projects, members } = useLoaderData<typeof loader>();
  const [searchParams] = useSearchParams();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const defaultProjectId = searchParams.get("projectId") || "";

  const [aiMode, setAiMode] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiResult, setAiResult] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  async function handleAiCreate() {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError("");
    try {
      const res = await fetch("/api/ai-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt,
          projectId: defaultProjectId,
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(err);
      }
      const data = await res.json();
      setAiResult(data);
    } catch (err: any) {
      setAiError(err.message || "AI generation failed");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Create New Task</h1>

      <div className="flex gap-2 mb-6">
        <Button
          variant={aiMode ? "secondary" : "primary"}
          onClick={() => setAiMode(false)}
        >
          Manual
        </Button>
        <Button
          variant={aiMode ? "primary" : "secondary"}
          onClick={() => setAiMode(true)}
        >
          AI Create
        </Button>
      </div>

      {aiMode && (
        <Card className="mb-6">
          <CardTitle>Describe your task</CardTitle>
          <p className="text-sm text-gray-500 mb-4">
            Tell the AI what you need done. It will generate a complete task with steps, priority, and assignee suggestion.
          </p>
          <Textarea
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="e.g., Design a landing page for our new product launch. It needs to have a hero section, features list, pricing, and a contact form. The design should be modern and mobile-friendly."
            rows={4}
          />
          {aiError && (
            <p className="text-sm text-red-600 mt-2">{aiError}</p>
          )}
          <Button onClick={handleAiCreate} disabled={aiLoading} className="mt-3">
            {aiLoading ? "AI is thinking..." : "Generate Task with AI"}
          </Button>
        </Card>
      )}

      <Card>
        <Form method="post" className="space-y-5">
          <input type="hidden" name="createdByAI" value={aiResult ? "true" : "false"} />

          <Select
            label="Project"
            name="projectId"
            defaultValue={defaultProjectId}
            required
            options={[
              { value: "", label: "Select a project..." },
              ...(projects as any[]).map((p) => ({ value: p.id, label: p.name })),
            ]}
          />

          <Input
            label="Task Title"
            name="title"
            defaultValue={aiResult?.title || ""}
            placeholder="What needs to be done?"
            required
          />

          <Textarea
            label="Description"
            name="description"
            defaultValue={aiResult?.description || ""}
            placeholder="Detailed description of the task"
          />

          <Textarea
            label="Steps (one per line)"
            name="steps"
            defaultValue={aiResult?.steps?.map((s: any) => s.text).join("\n") || ""}
            placeholder={"Step 1: Research competitors\nStep 2: Create wireframes\nStep 3: Build prototype"}
            rows={5}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Priority"
              name="priority"
              defaultValue={aiResult?.priority || "medium"}
              options={[
                { value: "low", label: "Low" },
                { value: "medium", label: "Medium" },
                { value: "high", label: "High" },
                { value: "urgent", label: "Urgent" },
              ]}
            />
            <Select
              label="Assign To"
              name="assigneeId"
              defaultValue={aiResult?.suggestedAssigneeId || ""}
              required
              options={[
                { value: "", label: "Select member..." },
                ...(members as any[]).map((m) => ({ value: m.id, label: m.displayName })),
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Deadline"
              name="deadline"
              type="date"
              defaultValue={
                aiResult?.suggestedDeadlineDays
                  ? new Date(Date.now() + aiResult.suggestedDeadlineDays * 86400000)
                      .toISOString()
                      .split("T")[0]
                  : ""
              }
            />
            <Input
              label="Estimated Hours"
              name="estimatedHours"
              type="number"
              step="0.5"
              defaultValue={aiResult?.estimatedHours || ""}
              placeholder="e.g., 4"
            />
          </div>

          <Textarea
            label="Benchmark Process"
            name="benchmarkProcess"
            placeholder="Document the process/steps to follow for this type of task"
            rows={3}
          />

          <Input
            label="Tags (comma separated)"
            name="tags"
            defaultValue={aiResult?.tags?.join(", ") || ""}
            placeholder="design, frontend, urgent"
          />

          <div className="flex gap-3">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Task"}
            </Button>
            <a href={defaultProjectId ? `/projects/${defaultProjectId}` : "/projects"}>
              <Button variant="secondary" type="button">Cancel</Button>
            </a>
          </div>
        </Form>
      </Card>
    </div>
  );
}
