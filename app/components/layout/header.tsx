import { Form } from "react-router";
import { getInitials } from "~/lib/utils";
import type { SessionUser } from "~/lib/auth.server";

export function Header({ user }: { user: SessionUser }) {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 ml-64">
      <div>
        <h2 className="text-sm font-medium text-gray-500">
          Welcome back, <span className="text-gray-900">{user.displayName}</span>
        </h2>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium capitalize">
          {user.role}
        </span>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-medium">
            {user.avatar ? (
              <img src={user.avatar} alt="" className="w-8 h-8 rounded-full" />
            ) : (
              getInitials(user.displayName)
            )}
          </div>
          <Form method="post" action="/auth/logout">
            <button
              type="submit"
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Logout
            </button>
          </Form>
        </div>
      </div>
    </header>
  );
}
