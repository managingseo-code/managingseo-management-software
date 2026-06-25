import { Form, useLoaderData, redirect, useNavigation } from "react-router";
import { requireAuth } from "~/lib/auth.server";
import { getAllMembers } from "~/lib/firestore.server";
import { adminDb } from "~/lib/firebase.server";
import { Card, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import type { Route } from "./+types/settings";

export function meta() {
  return [{ title: "Settings — WorkFlow AI" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireAuth(request);
  const members = await getAllMembers();

  const today = new Date().toISOString().split("T")[0];
  const usageDoc = await adminDb.collection("ai_usage").doc(today).get();
  const aiUsage = usageDoc.exists ? usageDoc.data() : { count: 0, breakdown: {} };

  return { user, members, aiUsage };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireAuth(request);
  if (user.role !== "owner") return new Response("Forbidden", { status: 403 });

  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "update-role") {
    const memberId = formData.get("memberId") as string;
    const newRole = formData.get("role") as string;
    await adminDb.collection("users").doc(memberId).update({ role: newRole });
  }

  return null;
}

export default function Settings() {
  const { user, members, aiUsage } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const usage = aiUsage as any;

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      {/* AI Usage */}
      <Card className="mb-6">
        <CardTitle>AI Usage Today</CardTitle>
        <div className="mt-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600">API Calls</span>
            <span className="font-medium">{usage?.count || 0} / 1,400</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3">
            <div
              className="bg-blue-500 h-3 rounded-full transition-all"
              style={{ width: `${Math.min(((usage?.count || 0) / 1400) * 100, 100)}%` }}
            />
          </div>
          <div className="grid grid-cols-4 gap-2 mt-3">
            {Object.entries(usage?.breakdown || {}).map(([key, val]) => (
              <div key={key} className="text-center p-2 bg-gray-50 rounded">
                <p className="text-lg font-bold text-gray-900">{val as number}</p>
                <p className="text-xs text-gray-500 capitalize">{key}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Team Members */}
      <Card className="mb-6">
        <CardTitle>Team Members</CardTitle>
        <div className="mt-4 space-y-3">
          {(members as any[]).map((member) => (
            <div key={member.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-medium">
                  {member.displayName?.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{member.displayName}</p>
                  <p className="text-xs text-gray-500">{member.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={member.role === "owner" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-600"}>
                  {member.role}
                </Badge>
                {user.role === "owner" && member.id !== user.uid && (
                  <Form method="post">
                    <input type="hidden" name="intent" value="update-role" />
                    <input type="hidden" name="memberId" value={member.id} />
                    <input type="hidden" name="role" value={member.role === "owner" ? "member" : "owner"} />
                    <Button size="sm" variant="ghost" type="submit">
                      {member.role === "owner" ? "Demote" : "Promote"}
                    </Button>
                  </Form>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* App Info */}
      <Card>
        <CardTitle>About</CardTitle>
        <div className="mt-3 text-sm text-gray-500 space-y-1">
          <p>WorkFlow AI — AI-Powered Work Management</p>
          <p>AI Provider: Google Gemini 2.0 Flash</p>
          <p>Database: Firebase Firestore</p>
          <p>Version: 1.0.0</p>
        </div>
      </Card>
    </div>
  );
}
