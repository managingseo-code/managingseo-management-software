import { requireAuth } from "~/lib/auth.server";
import { updateTaskStatus } from "~/lib/firestore.server";
import type { Route } from "./+types/api.task-status";

export async function action({ request }: Route.ActionArgs) {
  await requireAuth(request);
  const { taskId, oldStatus, newStatus, projectId } = await request.json();

  if (!taskId || !oldStatus || !newStatus || !projectId) {
    return new Response("Missing fields", { status: 400 });
  }

  await updateTaskStatus(taskId, oldStatus, newStatus, projectId);
  return Response.json({ success: true });
}
