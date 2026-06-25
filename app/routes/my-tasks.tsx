import { Link, useLoaderData } from "react-router";
import { requireAuth } from "~/lib/auth.server";
import { getTasksForUser } from "~/lib/firestore.server";
import { Card } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import { STATUS_COLORS, PRIORITY_COLORS, formatDate } from "~/lib/utils";
import type { Route } from "./+types/my-tasks";

export function meta() {
  return [{ title: "My Tasks — WorkFlow AI" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireAuth(request);
  const tasks = await getTasksForUser(user.uid);
  return { user, tasks };
}

export default function MyTasks() {
  const { tasks } = useLoaderData<typeof loader>();

  const grouped = {
    in_progress: (tasks as any[]).filter((t) => t.status === "in_progress"),
    pending: (tasks as any[]).filter((t) => t.status === "pending"),
    in_review: (tasks as any[]).filter((t) => t.status === "in_review"),
    rejected: (tasks as any[]).filter((t) => t.status === "rejected"),
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">My Tasks</h1>
        <p className="text-gray-500 mt-1">{(tasks as any[]).length} active tasks</p>
      </div>

      {(tasks as any[]).length === 0 ? (
        <Card className="text-center py-12">
          <p className="text-gray-500">No tasks assigned to you yet.</p>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([status, items]) =>
            items.length > 0 ? (
              <div key={status}>
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  {status.replace("_", " ")} ({items.length})
                </h2>
                <div className="space-y-2">
                  {items.map((task) => (
                    <Link key={task.id} to={`/tasks/${task.id}`}>
                      <Card className="hover:shadow-md transition-shadow cursor-pointer flex items-center justify-between py-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium text-gray-900">{task.title}</h3>
                            {task.createdByAI && <Badge className="bg-purple-100 text-purple-700">AI</Badge>}
                          </div>
                          <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">{task.description}</p>
                        </div>
                        <div className="flex items-center gap-3 ml-4">
                          <Badge className={PRIORITY_COLORS[task.priority]}>{task.priority}</Badge>
                          {task.deadline && (
                            <span className="text-xs text-gray-400">{formatDate(task.deadline)}</span>
                          )}
                          {task.steps?.length > 0 && (
                            <span className="text-xs text-gray-400">
                              {task.steps.filter((s: any) => s.done).length}/{task.steps.length} steps
                            </span>
                          )}
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
