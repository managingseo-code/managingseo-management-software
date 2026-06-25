import { Link, useLoaderData, Form, redirect } from "react-router";
import { requireAuth } from "~/lib/auth.server";
import { getProject, getTasksForProject, archiveProject, getAllMembers, updateProject } from "~/lib/firestore.server";
import { Card } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { STATUS_COLORS, PRIORITY_COLORS, formatDate } from "~/lib/utils";
import type { Route } from "./+types/projects.$id";

export function meta() {
  return [{ title: "Project — WorkFlow AI" }];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireAuth(request);
  const project = await getProject(params.id!);
  if (!project) throw new Response("Not found", { status: 404 });

  const tasks = await getTasksForProject(params.id!);
  const members = await getAllMembers();
  return { user, project, tasks, members };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireAuth(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "archive" && user.role === "owner") {
    await archiveProject(params.id!);
    return redirect("/projects");
  }

  if (intent === "add-member" && user.role === "owner") {
    const memberId = formData.get("memberId") as string;
    const project = await getProject(params.id!);
    if (project && !(project as any).memberIds?.includes(memberId)) {
      await updateProject(params.id!, {
        memberIds: [...((project as any).memberIds || []), memberId],
      });
    }
  }

  return null;
}

export default function ProjectDetail() {
  const { user, project, tasks, members } = useLoaderData<typeof loader>();
  const p = project as any;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link to="/projects" className="text-sm text-gray-500 hover:text-gray-700">
              Projects
            </Link>
            <span className="text-gray-300">/</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{p.name}</h1>
          <p className="text-gray-500 mt-1">{p.description}</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/tasks/new?projectId=${p.id}`}>
            <Button>+ New Task</Button>
          </Link>
          {user.role === "owner" && (
            <Form method="post">
              <input type="hidden" name="intent" value="archive" />
              <Button variant="danger" type="submit">Archive</Button>
            </Form>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        <MiniStat label="Total" value={p.taskCounts?.total || 0} />
        <MiniStat label="In Progress" value={p.taskCounts?.inProgress || 0} />
        <MiniStat label="In Review" value={p.taskCounts?.inReview || 0} />
        <MiniStat label="Completed" value={p.taskCounts?.completed || 0} />
      </div>

      <div className="space-y-3">
        {tasks.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-gray-500">No tasks yet.</p>
            <Link to={`/tasks/new?projectId=${p.id}`} className="text-blue-600 hover:underline text-sm mt-2 inline-block">
              Create the first task
            </Link>
          </Card>
        ) : (
          tasks.map((task: any) => {
            const member = (members as any[]).find((m) => m.id === task.assigneeId);
            return (
              <Link key={task.id} to={`/tasks/${task.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-gray-900">{task.title}</h3>
                      {task.createdByAI && (
                        <Badge className="bg-purple-100 text-purple-700">AI</Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-1">{task.description}</p>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    <Badge className={PRIORITY_COLORS[task.priority] || ""}>{task.priority}</Badge>
                    <Badge className={STATUS_COLORS[task.status] || ""}>{task.status.replace("_", " ")}</Badge>
                    {member && (
                      <span className="text-xs text-gray-500">{(member as any).displayName}</span>
                    )}
                    {task.deadline && (
                      <span className="text-xs text-gray-400">{formatDate(task.deadline)}</span>
                    )}
                  </div>
                </Card>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="text-center py-4">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </Card>
  );
}
