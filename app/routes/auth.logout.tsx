import { redirect } from "react-router";
import { buildClearCookieHeader } from "~/lib/auth.server";
import type { Route } from "./+types/auth.logout";

export async function action({ request }: Route.ActionArgs) {
  return redirect("/auth/login", {
    headers: { "Set-Cookie": buildClearCookieHeader() },
  });
}
