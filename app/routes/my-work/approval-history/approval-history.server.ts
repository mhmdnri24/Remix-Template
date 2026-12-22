import { db } from "../../../../src/prisma/db";

const p = db.orm.public;
type Row = Record<string, any>;
const obj = (v: unknown): Row => v && typeof v === "object" ? v as Row : {};
const str = (v: unknown, fallback = "") => typeof v === "string" ? v : fallback;
const date = (v: unknown) => v instanceof Date ? v.toISOString() : v ? new Date(String(v)).toISOString() : "";
const snapshotMembers = (task: Row): string[] => {
  const members = obj(obj(task.snapshot).target).members;
  return Array.isArray(members) ? members.map((m: Row) => str(m.userId)).filter(Boolean) : [];
};

export type HistoryFilters = {
  companyId: string; userId: string; status?: string; documentType?: string;
  requester?: string; approver?: string; search?: string; from?: string; to?: string;
  page?: number; pageSize?: number;
};

export async function getApprovalHistory(input: HistoryFilters) {
  const [cycles, tasks, decisions, histories, users, groups] = await Promise.all([
    p.ApprovalCycle.where({ companyId: input.companyId }).all(),
    p.ApprovalTask.all(), p.ApprovalDecision.all(), p.ApprovalHistory.all(),
    p.AppUser.all(), p.Workgroup.where({ companyId: input.companyId }).all(),
  ]);
  const userById = new Map<string, Row>(users.map((u: Row) => [u.id, u]));
  const groupById = new Map<string, Row>(groups.map((g: Row) => [g.id, g]));
  const cycleById = new Map<string, Row>(cycles.map((c: Row) => [c.id, c]));
  const tasksByCycle = new Map<string, Row[]>();
  const taskById = new Map<string, Row>();
  for (const task of tasks as Row[]) {
    if (!cycleById.has(task.approvalCycleId)) continue;
    tasksByCycle.set(task.approvalCycleId, [...(tasksByCycle.get(task.approvalCycleId) ?? []), task]);
    taskById.set(task.id, task);
  }
  const decisionsByCycle = new Map<string, Row[]>();
  for (const decision of decisions as Row[]) {
    const task = taskById.get(decision.approvalTaskId);
    if (task) decisionsByCycle.set(task.approvalCycleId, [...(decisionsByCycle.get(task.approvalCycleId) ?? []), decision]);
  }
  const historyByCycle = new Map<string, Row[]>();
  for (const history of histories as Row[]) if (cycleById.has(history.approvalCycleId)) {
    historyByCycle.set(history.approvalCycleId, [...(historyByCycle.get(history.approvalCycleId) ?? []), history]);
  }

  const relevantCycles = (cycles as Row[]).filter((cycle) => {
    const cycleTasks = tasksByCycle.get(cycle.id) ?? [];
    const cycleDecisions = decisionsByCycle.get(cycle.id) ?? [];
    const cycleHistory = historyByCycle.get(cycle.id) ?? [];
    return cycle.submittedById === input.userId ||
      cycleTasks.some((task) => task.assignedUserId === input.userId || snapshotMembers(task).includes(input.userId)) ||
      cycleDecisions.some((d) => d.actorUserId === input.userId) ||
      cycleHistory.some((h) => h.actorUserId === input.userId);
  });

  const rows = relevantCycles.map((cycle) => {
    const cycleTasks = (tasksByCycle.get(cycle.id) ?? []).sort((a, b) => a.stepNumber - b.stepNumber);
    const cycleDecisions = (decisionsByCycle.get(cycle.id) ?? []).sort((a, b) => date(a.decidedAt).localeCompare(date(b.decidedAt)));
    const cycleHistory = (historyByCycle.get(cycle.id) ?? []).sort((a, b) => date(a.createdAt).localeCompare(date(b.createdAt)));
    const taskDetails = cycleTasks.map((task) => {
      const target = obj(obj(task.snapshot).target);
      const members = Array.isArray(target.members) ? target.members.map((m: Row) => ({ id: str(m.userId), name: str(m.fullName, str(userById.get(str(m.userId))?.fullName, str(m.userId))) })) : [];
      const assignedUser = task.assignedUserId ? userById.get(task.assignedUserId) : null;
      const group = task.assignedWorkgroupId ? groupById.get(task.assignedWorkgroupId) : null;
      return {
        id: task.id, stepNumber: task.stepNumber, stepName: task.stepName,
        stepApprovalMode: task.stepApprovalMode, status: task.status,
        approverType: task.approverType, workgroupMode: task.workgroupMode,
        assignedUser: assignedUser ? { id: assignedUser.id, name: str(assignedUser.fullName, assignedUser.email) } : null,
        workgroup: group ? { id: group.id, code: group.code, name: group.name } : target.workgroupName ? { id: str(target.workgroupId), code: str(target.workgroupCode), name: str(target.workgroupName) } : null,
        members,
        decisions: cycleDecisions.filter((d) => d.approvalTaskId === task.id).map((d) => ({ id: d.id, actorId: d.actorUserId, actor: str(userById.get(d.actorUserId)?.fullName, d.actorUserId), decision: d.decision, comments: d.comments ?? null, decidedAt: date(d.decidedAt) })),
      };
    });
    const requester = userById.get(cycle.submittedById);
    const snapshot = obj(cycle.snapshot);
    const approvers = [...new Set(taskDetails.flatMap((t) => [t.assignedUser?.name, ...t.members.map((m: Row) => m.name)].filter(Boolean) as string[]))];
    const historyRows = cycleHistory.map((h) => ({ id: h.id, action: h.action, description: h.description ?? null, details: h.details ?? null, actorId: h.actorUserId ?? null, actor: h.actorUserId ? str(userById.get(h.actorUserId)?.fullName, h.actorUserId) : "System", createdAt: date(h.createdAt) }));
    const allDecisions = taskDetails.flatMap((t) => t.decisions.map((d: Row) => ({ ...d, stepNumber: t.stepNumber, stepName: t.stepName })));
    return {
      id: cycle.id, cycleNumber: cycle.cycleNumber, documentType: cycle.documentType,
      documentId: cycle.documentId, requesterId: cycle.submittedById,
      requester: str(requester?.fullName, requester?.email ?? cycle.submittedById),
      submittedAt: date(cycle.submittedAt), completedAt: date(cycle.completedAt),
      returnedAt: date(cycle.returnedAt), status: cycle.status,
      currentStepNumber: cycle.currentStepNumber, mapVersion: cycle.mapVersion,
      approvalMap: snapshot.map ?? null,
      documentLabel: str(snapshot.documentLabel, str(snapshot.subject, "")),
      snapshot, approvers, tasks: taskDetails, decisions: allDecisions,
      history: historyRows,
    };
  });

  let filtered = rows;
  if (input.status && input.status !== "ALL") filtered = filtered.filter((r) => r.status === input.status);
  if (input.documentType) filtered = filtered.filter((r) => r.documentType === input.documentType);
  if (input.requester) filtered = filtered.filter((r) => r.requesterId === input.requester);
  if (input.approver) filtered = filtered.filter((r) => r.tasks.some((t) => t.assignedUser?.id === input.approver || t.members.some((m: Row) => m.id === input.approver)) || r.decisions.some((d: Row) => d.actorId === input.approver));
  if (input.from) filtered = filtered.filter((r) => r.submittedAt.slice(0, 10) >= input.from!);
  if (input.to) filtered = filtered.filter((r) => r.submittedAt.slice(0, 10) <= input.to!);
  if (input.search) { const q = input.search.toLowerCase(); filtered = filtered.filter((r) => [r.documentId, r.documentType, r.documentLabel, r.requester, ...r.approvers].some((v) => String(v).toLowerCase().includes(q))); }
  filtered.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const summary = {
    total: rows.length,
    pending: rows.filter((r) => r.status === "PENDING").length,
    approved: rows.filter((r) => r.status === "APPROVED").length,
    rejected: rows.filter((r) => r.status === "REJECTED").length,
    returned: rows.filter((r) => r.status === "RETURNED").length,
    cancelled: rows.filter((r) => r.status === "CANCELLED").length,
  };
  const pageSize = Math.min(Math.max(input.pageSize ?? 20, 1), 100);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(input.page ?? 1, 1), pageCount);
  const approverMap = new Map<string, string>();
  for (const row of rows) {
    for (const task of row.tasks) {
      if (task.assignedUser) approverMap.set(task.assignedUser.id, task.assignedUser.name);
      for (const member of task.members) approverMap.set(member.id, member.name);
    }
    for (const d of row.decisions) approverMap.set(d.actorId, d.actor);
  }
  return {
    rows: filtered.slice((page - 1) * pageSize, page * pageSize), totalCount: filtered.length,
    page, pageSize, pageCount, summary,
    documentTypes: [...new Set(rows.map((r) => r.documentType))].sort(),
    requesters: [...new Map(rows.map((r) => [r.requesterId, { id: r.requesterId, name: r.requester }])).values()].sort((a, b) => a.name.localeCompare(b.name)),
    approvers: [...approverMap].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
  };
}
