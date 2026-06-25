import { adminDb } from "./firebase.server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

// ─── Users ───

export async function createUser(uid: string, data: {
  email: string;
  displayName: string;
  role?: "owner" | "member";
  avatar?: string;
}) {
  await adminDb.collection("users").doc(uid).set({
    email: data.email,
    displayName: data.displayName,
    role: data.role || "member",
    avatar: data.avatar || "",
    createdAt: FieldValue.serverTimestamp(),
    stats: {
      tasksCompleted: 0,
      tasksRejected: 0,
      avgCompletionDays: 0,
      onTimeRate: 100,
      qualityScore: 0,
    },
  });
}

export async function getUser(uid: string) {
  const doc = await adminDb.collection("users").doc(uid).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

export async function getAllMembers() {
  const snapshot = await adminDb.collection("users").orderBy("displayName").get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

// ─── Projects ───

export async function createProject(data: {
  name: string;
  description: string;
  ownerId: string;
  memberIds: string[];
}) {
  const ref = await adminDb.collection("projects").add({
    ...data,
    status: "active",
    createdAt: FieldValue.serverTimestamp(),
    taskCounts: { total: 0, pending: 0, inProgress: 0, inReview: 0, completed: 0, rejected: 0 },
  });
  return ref.id;
}

export async function getProject(projectId: string) {
  const doc = await adminDb.collection("projects").doc(projectId).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

export async function getProjectsForUser(userId: string, role: string) {
  if (role === "owner") {
    const snapshot = await adminDb.collection("projects")
      .where("status", "==", "active")
      .orderBy("createdAt", "desc")
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }
  const snapshot = await adminDb.collection("projects")
    .where("memberIds", "array-contains", userId)
    .where("status", "==", "active")
    .get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function updateProject(projectId: string, data: Record<string, any>) {
  await adminDb.collection("projects").doc(projectId).update(data);
}

export async function archiveProject(projectId: string) {
  await adminDb.collection("projects").doc(projectId).update({ status: "archived" });
}

// ─── Tasks ───

export async function createTask(data: {
  projectId: string;
  title: string;
  description: string;
  assigneeId: string;
  createdBy: string;
  priority: string;
  deadline: string | null;
  steps: { text: string; done: boolean }[];
  createdByAI?: boolean;
  benchmark?: { process: string; estimatedHours: number; actualHours: number | null; suggestedByAI: boolean };
  tags?: string[];
}) {
  const ref = await adminDb.collection("tasks").add({
    ...data,
    status: "pending",
    createdAt: FieldValue.serverTimestamp(),
    completedAt: null,
    deliverable: "",
    aiVerification: { status: null, score: 0, feedback: "", checkedAt: null },
    comments: [],
    tags: data.tags || [],
    deadline: data.deadline ? Timestamp.fromDate(new Date(data.deadline)) : null,
    benchmark: data.benchmark || { process: "", estimatedHours: 0, actualHours: null, suggestedByAI: false },
  });

  await adminDb.collection("projects").doc(data.projectId).update({
    "taskCounts.total": FieldValue.increment(1),
    "taskCounts.pending": FieldValue.increment(1),
  });

  return ref.id;
}

export async function getTask(taskId: string) {
  const doc = await adminDb.collection("tasks").doc(taskId).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

export async function getTasksForProject(projectId: string) {
  const snapshot = await adminDb.collection("tasks")
    .where("projectId", "==", projectId)
    .orderBy("createdAt", "desc")
    .get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function getTasksForUser(userId: string) {
  const snapshot = await adminDb.collection("tasks")
    .where("assigneeId", "==", userId)
    .where("status", "in", ["pending", "in_progress", "in_review", "rejected"])
    .orderBy("createdAt", "desc")
    .get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function updateTaskStatus(taskId: string, oldStatus: string, newStatus: string, projectId: string) {
  const statusFieldMap: Record<string, string> = {
    pending: "taskCounts.pending",
    in_progress: "taskCounts.inProgress",
    in_review: "taskCounts.inReview",
    completed: "taskCounts.completed",
    rejected: "taskCounts.rejected",
  };

  const taskUpdate: Record<string, any> = { status: newStatus };
  if (newStatus === "completed") taskUpdate.completedAt = FieldValue.serverTimestamp();

  await adminDb.collection("tasks").doc(taskId).update(taskUpdate);

  const projectUpdate: Record<string, any> = {};
  if (statusFieldMap[oldStatus]) projectUpdate[statusFieldMap[oldStatus]] = FieldValue.increment(-1);
  if (statusFieldMap[newStatus]) projectUpdate[statusFieldMap[newStatus]] = FieldValue.increment(1);
  await adminDb.collection("projects").doc(projectId).update(projectUpdate);
}

export async function updateTask(taskId: string, data: Record<string, any>) {
  await adminDb.collection("tasks").doc(taskId).update(data);
}

// ─── Dashboard Stats ───

export async function getDashboardStats(userId: string, role: string) {
  let projectsQuery;
  if (role === "owner") {
    projectsQuery = adminDb.collection("projects").where("status", "==", "active");
  } else {
    projectsQuery = adminDb.collection("projects")
      .where("memberIds", "array-contains", userId)
      .where("status", "==", "active");
  }

  const projects = await projectsQuery.get();
  const totals = { total: 0, pending: 0, inProgress: 0, inReview: 0, completed: 0, rejected: 0 };

  projects.docs.forEach((doc) => {
    const tc = doc.data().taskCounts || {};
    totals.total += tc.total || 0;
    totals.pending += tc.pending || 0;
    totals.inProgress += tc.inProgress || 0;
    totals.inReview += tc.inReview || 0;
    totals.completed += tc.completed || 0;
    totals.rejected += tc.rejected || 0;
  });

  return { taskCounts: totals, projectCount: projects.size };
}

// ─── Benchmarks ───

export async function saveBenchmark(data: {
  taskId: string;
  projectId: string;
  taskTitle: string;
  process: string;
  estimatedHours: number;
  actualHours: number;
  tags: string[];
}) {
  await adminDb.collection("benchmarks").add({
    ...data,
    createdAt: FieldValue.serverTimestamp(),
  });
}

export async function getSimilarBenchmarks(tags: string[], limit = 5) {
  if (tags.length === 0) return [];
  const snapshot = await adminDb.collection("benchmarks")
    .where("tags", "array-contains-any", tags.slice(0, 10))
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}
