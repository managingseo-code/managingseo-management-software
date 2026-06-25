import { requireAuth } from "~/lib/auth.server";
import { callGemini } from "~/lib/gemini.server";
import { getTask } from "~/lib/firestore.server";
import { taskVerificationPrompt } from "~/lib/ai-prompts";
import type { Route } from "./+types/api.ai-verify";

export async function action({ request }: Route.ActionArgs) {
  await requireAuth(request);
  const { taskId } = await request.json();

  if (!taskId) {
    return new Response("Missing taskId", { status: 400 });
  }

  const task = await getTask(taskId);
  if (!task) {
    return new Response("Task not found", { status: 404 });
  }

  const t = task as any;
  const aiPrompt = taskVerificationPrompt(
    { title: t.title, description: t.description, steps: t.steps || [] },
    t.deliverable || ""
  );

  try {
    const result = await callGemini(aiPrompt, "verification");
    const parsed = JSON.parse(result);
    return Response.json(parsed);
  } catch (err: any) {
    return new Response(err.message || "AI verification failed", { status: 500 });
  }
}
