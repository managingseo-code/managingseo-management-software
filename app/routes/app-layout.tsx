import { Outlet, useLoaderData } from "react-router";
import { requireAuth } from "~/lib/auth.server";
import { Sidebar } from "~/components/layout/sidebar";
import { Header } from "~/components/layout/header";
import type { Route } from "./+types/app-layout";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireAuth(request);
  return { user };
}

export default function AppLayout() {
  const { user } = useLoaderData<typeof loader>();

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar role={user.role} />
      <Header user={user} />
      <main className="ml-64 pt-16 p-6">
        <Outlet />
      </main>
    </div>
  );
}
