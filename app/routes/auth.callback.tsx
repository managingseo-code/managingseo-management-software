import { redirect } from "react-router";
import { adminAuth, adminDb } from "~/lib/firebase.server";
import { createUser, getUser } from "~/lib/firestore.server";
import { createSessionCookie, buildSessionCookieHeader } from "~/lib/auth.server";
import type { Route } from "./+types/auth.callback";

export async function action({ request }: Route.ActionArgs) {
  const { idToken } = await request.json();
  if (!idToken) throw new Response("Missing token", { status: 400 });

  const decoded = await adminAuth.verifyIdToken(idToken);
  const existingUser = await getUser(decoded.uid);

  if (!existingUser) {
    const usersSnapshot = await adminDb.collection("users").limit(1).get();
    const isFirstUser = usersSnapshot.empty;

    await createUser(decoded.uid, {
      email: decoded.email || "",
      displayName: decoded.name || decoded.email?.split("@")[0] || "User",
      role: isFirstUser ? "owner" : "member",
      avatar: decoded.picture || "",
    });
  }

  const sessionCookie = await createSessionCookie(idToken);

  return redirect("/dashboard", {
    headers: { "Set-Cookie": buildSessionCookieHeader(sessionCookie) },
  });
}
