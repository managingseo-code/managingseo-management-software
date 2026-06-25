import { requireAuth } from "~/lib/auth.server";
import { callGemini } from "~/lib/gemini.server";
import { adminDb } from "~/lib/firebase.server";
import { qaPrompt } from "~/lib/ai-prompts";
import type { Route } from "./+types/api.ai-qa";

export async function action({ request }: Route.ActionArgs) {
  await requireAuth(request);
  const { question } = await request.json();

  if (!question) {
    return new Response("Missing question", { status: 400 });
  }

  const tasksSnapshot = await adminDb.collection("tasks")
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  const usersSnapshot = await adminDb.collection("users").get();
  const usersMap = new Map(usersSnapshot.docs.map((d) => [d.id, d.data().displayName]));

  const taskHistory = tasksSnapshot.docs.map((doc) => {
    const d = doc.data();
    return {
      title: d.title,
      assignee: usersMap.get(d.assigneeId) || "Unknown",
      status: d.status,
      completedAt: d.completedAt?.toDate?.()?.toISOString() || "",
      process: d.benchmark?.process || "",
    };
  });

  const aiPromptText = qaPrompt(question, taskHistory);

  try {
    const result = await callGemini(aiPromptText, "qa");
    const parsed = JSON.parse(result);
    return Response.json(parsed);
  } catch (err: any) {
    return new Response(err.message || "AI Q&A failed", { status: 500 });
  }
}
