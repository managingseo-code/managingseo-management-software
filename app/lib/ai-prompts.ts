export function taskCreationPrompt(
  userInput: string,
  teamMembers: { id: string; name: string; currentTasks: number }[],
  projectName: string
): string {
  return `You are a task management AI. Create a structured task from the user's description.

Project: ${projectName}

Team members and their current workload:
${teamMembers.map((m) => `- ${m.name} (ID: ${m.id}) — ${m.currentTasks} active tasks`).join("\n")}

User's description: "${userInput}"

Return a JSON object with:
{
  "title": "Clear, actionable task title",
  "description": "Detailed description of what needs to be done",
  "steps": [{"text": "Step 1 description"}, {"text": "Step 2 description"}],
  "priority": "low" | "medium" | "high" | "urgent",
  "estimatedHours": number,
  "suggestedAssigneeId": "team member ID best suited based on workload",
  "suggestedDeadlineDays": number (days from now),
  "tags": ["relevant", "tags"]
}`;
}

export function taskVerificationPrompt(
  task: { title: string; description: string; steps: { text: string; done: boolean }[] },
  deliverable: string
): string {
  return `You are a quality verification AI agent. Check if the task deliverable meets the requirements.

Task: ${task.title}
Description: ${task.description}

Checklist steps:
${task.steps.map((s, i) => `${i + 1}. [${s.done ? "x" : " "}] ${s.text}`).join("\n")}

Deliverable submitted:
"${deliverable}"

Evaluate thoroughly. Return JSON:
{
  "status": "approved" | "rejected",
  "score": 0-100,
  "feedback": "Specific feedback explaining the decision",
  "unmetCriteria": ["List of any unmet requirements"]
}`;
}

export function qaPrompt(
  question: string,
  taskHistory: { title: string; assignee: string; status: string; completedAt: string; process: string }[]
): string {
  return `You are a knowledge assistant for a project management tool. Answer the user's question based on task history data.

Task history:
${taskHistory.map((t) => `- "${t.title}" assigned to ${t.assignee}, status: ${t.status}, completed: ${t.completedAt || "N/A"}, process: ${t.process || "N/A"}`).join("\n")}

User's question: "${question}"

Return JSON:
{
  "answer": "Clear, helpful answer based on the data",
  "relatedTasks": ["titles of relevant tasks"],
  "confidence": "high" | "medium" | "low"
}`;
}

export function benchmarkSuggestionPrompt(
  newTaskDescription: string,
  similarBenchmarks: { taskTitle: string; process: string; estimatedHours: number; actualHours: number }[]
): string {
  return `You are a process benchmark AI. Suggest a process and time estimate for a new task based on similar completed tasks.

New task: "${newTaskDescription}"

Similar past tasks:
${similarBenchmarks.map((b) => `- "${b.taskTitle}": Process: ${b.process}, Estimated: ${b.estimatedHours}h, Actual: ${b.actualHours}h`).join("\n")}

Return JSON:
{
  "suggestedProcess": "Step-by-step process recommendation",
  "estimatedHours": number,
  "reasoning": "Why this estimate based on similar tasks"
}`;
}

export function weeklyDigestPrompt(
  stats: { completed: number; rejected: number; overdue: number; newTasks: number },
  memberPerformance: { name: string; completed: number; avgScore: number; onTimeRate: number }[]
): string {
  return `Generate a weekly team performance digest.

This week's stats:
- Tasks completed: ${stats.completed}
- Tasks rejected: ${stats.rejected}
- Overdue tasks: ${stats.overdue}
- New tasks created: ${stats.newTasks}

Team member performance:
${memberPerformance.map((m) => `- ${m.name}: ${m.completed} completed, avg quality: ${m.avgScore}/100, on-time: ${m.onTimeRate}%`).join("\n")}

Return JSON:
{
  "summary": "300-word executive summary",
  "highlights": ["top 3 positive highlights"],
  "concerns": ["any areas of concern"],
  "recommendations": ["actionable recommendations"]
}`;
}
