import { Link, useLoaderData } from "react-router";
import { requireAuth } from "~/lib/auth.server";
import { getProjectsForUser } from "~/lib/firestore.server";
import { Card } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import type { Route } from "./+types/projects";

export function meta() {
  return [{ title: "Projects — WorkFlow AI" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireAuth(request);
  const projects = await getProjectsForUser(user.uid, user.role);
  return { user, projects };
}

export default function Projects() {
  const { user, projects } = useLoaderData<typeof loader>();

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-500 mt-1">{projects.length} active projects</p>
        </div>
        {user.role === "owner" && (
          <Link to="/projects/new">
            <Button>+ New Project</Button>
          </Link>
        )}
      </div>

      {projects.length === 0 ? (
        <Card className="text-center py-12">
          <p className="text-gray-500 mb-4">No projects yet</p>
          {user.role === "owner" && (
            <Link to="/projects/new">
              <Button>Create Your First Project</Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project: any) => (
            <Link key={project.id} to={`/projects/${project.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                <h3 className="text-lg font-semibold text-gray-900">{project.name}</h3>
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{project.description}</p>
                <div className="flex items-center gap-2 mt-4">
                  <Badge className="bg-blue-100 text-blue-700">
                    {project.taskCounts?.total || 0} tasks
                  </Badge>
                  <Badge className="bg-green-100 text-green-700">
                    {project.taskCounts?.completed || 0} done
                  </Badge>
                  <Badge className="bg-gray-100 text-gray-600">
                    {project.memberIds?.length || 0} members
                  </Badge>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
