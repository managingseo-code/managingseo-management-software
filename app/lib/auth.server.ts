import { redirect } from "react-router";
import { adminAuth, adminDb } from "./firebase.server";

const SESSION_COOKIE_NAME = "__session";
const SESSION_EXPIRY = 60 * 60 * 24 * 5 * 1000; // 5 days

export async function createSessionCookie(idToken: string) {
  const sessionCookie = await adminAuth.createSessionCookie(idToken, {
    expiresIn: SESSION_EXPIRY,
  });
  return sessionCookie;
}

export function getSessionCookie(request: Request): string | null {
  const cookieHeader = request.headers.get("Cookie") || "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const [key, ...val] = c.trim().split("=");
      return [key, val.join("=")];
    })
  );
  return cookies[SESSION_COOKIE_NAME] || null;
}

export function buildSessionCookieHeader(sessionCookie: string) {
  return `${SESSION_COOKIE_NAME}=${sessionCookie}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_EXPIRY / 1000}; Secure`;
}

export function buildClearCookieHeader() {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export interface SessionUser {
  uid: string;
  email: string;
  displayName: string;
  role: "owner" | "member";
  avatar: string;
}

export async function getSessionUser(request: Request): Promise<SessionUser | null> {
  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) return null;

  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    const userDoc = await adminDb.collection("users").doc(decoded.uid).get();

    if (!userDoc.exists) return null;

    const data = userDoc.data()!;
    return {
      uid: decoded.uid,
      email: data.email || decoded.email || "",
      displayName: data.displayName || decoded.name || "User",
      role: data.role || "member",
      avatar: data.avatar || "",
    };
  } catch {
    return null;
  }
}

export async function requireAuth(request: Request): Promise<SessionUser> {
  const user = await getSessionUser(request);
  if (!user) throw redirect("/auth/login");
  return user;
}

export async function requireOwner(request: Request): Promise<SessionUser> {
  const user = await requireAuth(request);
  if (user.role !== "owner") throw redirect("/dashboard");
  return user;
}
