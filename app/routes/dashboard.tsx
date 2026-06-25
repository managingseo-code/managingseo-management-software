import { useLoaderData } from "react-router";
import { requireAuth } from "~/lib/auth.server";
import { getDashboardStats } from "~/lib/firestore.server";
import { Card, CardTitle } from "~/components/ui/card";
import type { Route } from "./+types/dashboard";

export function meta() {
  return [{ title: "Dashboard — WorkFlow AI" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireAuth(request);
  const stats = await getDashboardStats(user.uid, user.role);
  return { user, stats };
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Card>
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
    </Card>
  );
}

export default function Dashboard() {
  const { user, stats } = useLoaderData<typeof loader>();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">
          {user.role === "owner" ? "Overview of all projects and tasks" : "Your task overview"}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Tasks" value={stats.taskCounts.total} color="text-gray-900" />
        <StatCard label="In Progress" value={stats.taskCounts.inProgress} color="text-blue-600" />
        <StatCard label="In Review" value={stats.taskCounts.inReview} color="text-yellow-600" />
        <StatCard label="Completed" value={stats.taskCounts.completed} color="text-green-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardTitle>Task Status Breakdown</CardTitle>
          <div className="mt-4 space-y-3">
            <StatusBar label="Pending" value={stats.taskCounts.pending} total={stats.taskCounts.total} color="bg-gray-400" />
            <StatusBar label="In Progress" value={stats.taskCounts.inProgress} total={stats.taskCounts.total} color="bg-blue-500" />
            <StatusBar label="In Review" value={stats.taskCounts.inReview} total={stats.taskCounts.total} color="bg-yellow-500" />
            <StatusBar label="Completed" value={stats.taskCounts.completed} total={stats.taskCounts.total} color="bg-green-500" />
            <StatusBar label="Rejected" value={stats.taskCounts.rejected} total={stats.taskCounts.total} color="bg-red-500" />
          </div>
        </Card>

        <Card>
          <CardTitle>Quick Actions</CardTitle>
          <div className="mt-4 space-y-3">
            <a
              href="/tasks/new"
              className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <span className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-lg">+</span>
              <div>
                <p className="font-medium text-gray-900">Create Task with AI</p>
                <p className="text-sm text-gray-500">Describe it — AI writes the full task</p>
              </div>
            </a>
            <a
              href="/projects/new"
              className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <span className="w-10 h-10 rounded-lg bg-green-100 text-green-600 flex items-center justify-center text-lg">+</span>
              <div>
                <p className="font-medium text-gray-900">New Project</p>
                <p className="text-sm text-gray-500">Create a new project workspace</p>
              </div>
            </a>
            <a
              href="/ai-chat"
              className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <span className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center text-lg">?</span>
              <div>
                <p className="font-medium text-gray-900">Ask AI Assistant</p>
                <p className="text-sm text-gray-500">Query task history and get insights</p>
              </div>
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}

function StatusBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-medium text-gray-900">{value}</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
