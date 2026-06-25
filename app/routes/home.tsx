import { redirect } from "react-router";
import { getSessionUser } from "~/lib/auth.server";
import type { Route } from "./+types/home";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request);
  if (user) throw redirect("/dashboard");
  throw redirect("/auth/login");
}

export default function Home() {
  return null;
}
