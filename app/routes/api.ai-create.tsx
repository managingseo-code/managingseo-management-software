import { requireAuth } from "~/lib/auth.server";
import { callGemini } from "~/lib/gemini.server";
import { getAllMembers, getTasksForUser, getProject } from "~/lib/firestore.server";
import { taskCreationPrompt } from "~/lib/ai-prompts";
import type { Route } from "./+types/api.ai-create";

export async function action({ request }: Route.ActionArgs) {
  const user = await requireAuth(request);
  const { prompt, projectId } = await request.json();

  if (!prompt) {
    return new Response("Missing prompt", { status: 400 });
  }

  const members = await getAllMembers();
  const teamMembers = await Promise.all(
    (members as any[]).map(async (m) => {
      const tasks = await getTasksForUser(m.id);
      return { id: m.id, name: m.displayName, currentTasks: (tasks as any[]).length };
    })
  );

  const project = projectId ? await getProject(projectId) : null;
  const projectName = (project as any)?.name || "General";

  const aiPrompt = taskCreationPrompt(prompt, teamMembers, projectName);

  try {
    const result = await callGemini(aiPrompt, "creation");
    const parsed = JSON.parse(result);
    return Response.json(parsed);
  } catch (err: any) {
    return new Response(err.message || "AI generation failed", { status: 500 });
  }
}
