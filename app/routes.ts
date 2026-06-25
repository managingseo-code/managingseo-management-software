import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("auth/login", "routes/auth.login.tsx"),
  route("auth/callback", "routes/auth.callback.tsx"),
  route("auth/logout", "routes/auth.logout.tsx"),

  layout("routes/app-layout.tsx", [
    route("dashboard", "routes/dashboard.tsx"),
    route("projects", "routes/projects.tsx"),
    route("projects/new", "routes/projects.new.tsx"),
    route("projects/:id", "routes/projects.$id.tsx"),
    route("tasks/new", "routes/tasks.new.tsx"),
    route("tasks/:id", "routes/tasks.$id.tsx"),
    route("my-tasks", "routes/my-tasks.tsx"),
    route("ai-chat", "routes/ai-chat.tsx"),
    route("settings", "routes/settings.tsx"),
  ]),

  route("api/ai-create", "routes/api.ai-create.tsx"),
  route("api/ai-verify", "routes/api.ai-verify.tsx"),
  route("api/ai-qa", "routes/api.ai-qa.tsx"),
  route("api/task-status", "routes/api.task-status.tsx"),
] satisfies RouteConfig;
