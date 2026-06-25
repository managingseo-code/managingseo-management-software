import { Form, redirect, useLoaderData, useNavigation } from "react-router";
import { requireOwner } from "~/lib/auth.server";
import { createProject, getAllMembers } from "~/lib/firestore.server";
import { Card, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Input, Textarea } from "~/components/ui/input";
import type { Route } from "./+types/projects.new";

export function meta() {
  return [{ title: "New Project — WorkFlow AI" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireOwner(request);
  const members = await getAllMembers();
  return { user, members };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireOwner(request);
  const formData = await request.formData();

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const memberIds = formData.getAll("members") as string[];

  if (!memberIds.includes(user.uid)) {
    memberIds.push(user.uid);
  }

  const projectId = await createProject({
    name,
    description,
    ownerId: user.uid,
    memberIds,
  });

  return redirect(`/projects/${projectId}`);
}

export default function NewProject() {
  const { members } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Create New Project</h1>

      <Card>
        <Form method="post" className="space-y-6">
          <Input
            label="Project Name"
            name="name"
            placeholder="e.g., Website Redesign"
            required
          />
          <Textarea
            label="Description"
            name="description"
            placeholder="What is this project about?"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Team Members
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {members.map((member: any) => (
                <label key={member.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="members"
                    value={member.id}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{member.displayName}</span>
                  <span className="text-xs text-gray-400">({member.email})</span>
                </label>
              ))}
              {members.length === 0 && (
                <p className="text-sm text-gray-400">No team members yet. Invite them to sign up first.</p>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Project"}
            </Button>
            <a href="/projects">
              <Button variant="secondary" type="button">Cancel</Button>
            </a>
          </div>
        </Form>
      </Card>
    </div>
  );
}
