import { db } from "../../../../src/prisma/db";
import { decideApprovalTask } from "../../../.server/approval-engine/approval-engine.server";
import type { ApprovalDecision } from "./types/approval.types";
import { syncAwardApprovalOutcome } from "../../../.server/procurement/bidding.server";
import { syncPurchaseRequisitionApprovalOutcome } from "../../procurement/purchase-requisitions/purchase-requisition.server";
import { syncPurchaseRequestApprovalOutcome } from "../../procurement/purchase-requests/purchase-request.server";
import { syncPurchaseOrderApprovalOutcome } from "../../procurement/purchase-orders/purchase-order.server";
import { syncPurchaseReceiptApprovalOutcome } from "../../procurement/purchase-receipts/purchase-receipt.server";
import { syncApBillApprovalOutcome } from "../../accounts-payable/vendor-invoices/vendor-invoice.server";

const p = db.orm.public;
type AnyRow = Record<string, any>;
const object = (value: unknown): AnyRow => value && typeof value === "object" ? value as AnyRow : {};
const text = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;

function snapshotMembers(task: AnyRow): string[] {
  const target = object(object(task.snapshot).target);
  return Array.isArray(target.members) ? target.members.map((m: AnyRow) => text(m.userId)).filter(Boolean) : [];
}

/** Inbox is scoped by session company and only includes tasks related to the actor. */
export async function getMyApprovalInbox(input: {
  companyId: string; userId: string; status?: string; search?: string;
  documentType?: string; requester?: string; from?: string; to?: string; page?: number; pageSize?: number;
}) {
  const [cycles, groups, memberships, userCompanies, users] = await Promise.all([
    p.ApprovalCycle.where({ companyId: input.companyId }).all(),
    p.Workgroup.where({ companyId: input.companyId }).all(),
    p.WorkgroupMember.all(),
    p.UserCompany.where({ userId: input.userId, companyId: input.companyId, isActive: true }).all(),
    p.AppUser.all(),
  ]);
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const userById = new Map(users.map((u) => [u.id, u]));
  const activeCompanyIds = new Set(userCompanies.map((x) => x.id));
  const activeWorkgroupIds = new Set(groups.filter((g) => g.isActive).map((g) => g.id));
  const activeGroupIds = new Set(memberships.filter((m) => m.isActive && activeCompanyIds.has(m.userCompanyId) && activeWorkgroupIds.has(m.workgroupId)).map((m) => m.workgroupId));
  const cycleById = new Map(cycles.map((c) => [c.id, c]));
  const allTasks = await p.ApprovalTask.all();
  const decisions = await p.ApprovalDecision.all();
  const histories = await p.ApprovalHistory.all();
  const decisionByTask = new Map<string, AnyRow[]>();
  for (const d of decisions) decisionByTask.set(d.approvalTaskId, [...(decisionByTask.get(d.approvalTaskId) ?? []), d]);
  const taskIdsByCycle = new Map<string, Set<string>>();
  for (const task of allTasks) taskIdsByCycle.set(task.approvalCycleId, (taskIdsByCycle.get(task.approvalCycleId) ?? new Set()).add(task.id));
  const relevant = allTasks.filter((task) => {
    const cycle = cycleById.get(task.approvalCycleId);
    if (!cycle || cycle.companyId !== input.companyId) return false;
    const ownDecision = (decisionByTask.get(task.id) ?? []).some((d) => d.actorUserId === input.userId);
    if (task.assignedUserId === input.userId || ownDecision) return true;
    if (!task.assignedWorkgroupId) return false;
    // Historical visibility follows frozen membership; pending visibility also requires current active membership.
    const inSnapshot = snapshotMembers(task).includes(input.userId);
    return inSnapshot && (task.status !== "PENDING" || activeGroupIds.has(task.assignedWorkgroupId));
  });

  const rows = relevant.map((task): any => {
    const cycle = cycleById.get(task.approvalCycleId)!;
    const requester = userById.get(cycle.submittedById);
    const group = task.assignedWorkgroupId ? groupById.get(task.assignedWorkgroupId) : null;
    const assigned = task.assignedUserId ? userById.get(task.assignedUserId) : null;
    const targetMembers = snapshotMembers(task);
    const canProcess = cycle.status === "PENDING" && task.status === "PENDING" &&
      (task.assignedUserId === input.userId || (!!task.assignedWorkgroupId && activeGroupIds.has(task.assignedWorkgroupId) && targetMembers.includes(input.userId)));
    const taskDecisions = decisionByTask.get(task.id) ?? [];
    const taskHistory = histories.filter((h) => h.approvalCycleId === cycle.id).map((h) => ({
      action: h.action, description: h.description ?? null,
      actor: h.actorUserId ? text(userById.get(h.actorUserId)?.fullName, "System") : "System",
      createdAt: h.createdAt.toISOString(),
    }));
    const snap = object(cycle.snapshot);
    const step = Array.isArray(snap.steps) ? snap.steps.find((s: AnyRow) => s.stepNumber === task.stepNumber) : null;
    const cycleTaskIds = taskIdsByCycle.get(cycle.id) ?? new Set<string>();
    const decisionRows = decisions.filter((d) => cycleTaskIds.has(d.approvalTaskId)).map((d) => ({ actor: text(userById.get(d.actorUserId)?.fullName, d.actorUserId), decision: d.decision, comments: d.comments ?? null, decidedAt: d.decidedAt.toISOString() }));
    return {
      id: task.id, cycleId: cycle.id, documentType: cycle.documentType, documentId: cycle.documentId,
      requester: text(requester?.fullName, cycle.submittedById), requesterId: cycle.submittedById,
      submittedAt: cycle.submittedAt.toISOString(), currentStep: cycle.currentStepNumber,
      stepName: task.stepName, stepMode: task.stepApprovalMode, approvalMapLabel: text(snap.map?.name, text(snap.map?.code, "-")),
      assignment: assigned ? assigned.fullName : group ? `${group.name} (${task.workgroupMode ?? "WORKGROUP"})` : "-",
      status: task.status, cycleStatus: cycle.status,
      subject: text(object(task.snapshot).subject, text(object(cycle.snapshot).documentLabel, "")),
      snapshot: cycle.snapshot, taskSnapshot: task.snapshot, canProcess,
      approverNames: targetMembers.length ? targetMembers.map((id: string) => text(userById.get(id)?.fullName, id)) : (assigned ? [assigned.fullName] : []),
      decisions: decisionRows, history: taskHistory,
    };
  });
  let filtered = rows;
  if (input.status && input.status !== "ALL") filtered = filtered.filter((r) => r.status === input.status);
  if (input.documentType) filtered = filtered.filter((r) => r.documentType === input.documentType);
  if (input.requester) filtered = filtered.filter((r) => r.requesterId === input.requester);
  if (input.from) filtered = filtered.filter((r) => r.submittedAt.slice(0, 10) >= input.from!);
  if (input.to) filtered = filtered.filter((r) => r.submittedAt.slice(0, 10) <= input.to!);
  if (input.search) { const q = input.search.toLowerCase(); filtered = filtered.filter((r) => [r.documentId, r.documentType, r.requester, r.subject, r.stepName].some((v) => String(v).toLowerCase().includes(q))); }
  filtered.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const summary = {
    pending: rows.filter((r) => r.status === "PENDING" && r.cycleStatus === "PENDING").length,
    approved: rows.filter((r) => r.status === "APPROVED").length,
    rejected: rows.filter((r) => r.status === "REJECTED").length,
    returned: rows.filter((r) => r.status === "RETURNED").length,
  };
  const pageSize = Math.min(Math.max(input.pageSize ?? 20, 1), 100);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(input.page ?? 1, 1), pageCount);
  return { rows: filtered.slice((page - 1) * pageSize, page * pageSize), totalCount: filtered.length, page, pageSize, summary, documentTypes: [...new Set(rows.map((r) => r.documentType))], requesters: [...new Map(rows.map((r) => [r.requesterId, { id: r.requesterId, name: r.requester }])).values()] };
}

/** Check live company membership and frozen snapshot target before delegating to Engine. */
export async function processMyApproval(input: { companyId: string; userId: string; taskId: string; decision: ApprovalDecision; comments?: string }) {
  const task = await p.ApprovalTask.where({ id: input.taskId }).first();
  if (!task) return { success: false as const, status: "NOT_FOUND", message: "Approval task not found." };
  const cycle = await p.ApprovalCycle.where({ id: task.approvalCycleId, companyId: input.companyId }).first();
  if (!cycle) return { success: false as const, status: "NOT_FOUND", message: "Approval task not found in active company." };
  if (cycle.status !== "PENDING" || task.status !== "PENDING") return { success: false as const, status: "INVALID_STATE", message: "This approval task is no longer pending." };
  if (task.assignedUserId !== input.userId) {
    if (!task.assignedWorkgroupId || !snapshotMembers(task).includes(input.userId)) return { success: false as const, status: "FORBIDDEN", message: "You are not an approver for this task." };
    const userCompany = await p.UserCompany.where({ userId: input.userId, companyId: input.companyId, isActive: true }).first();
    if (!userCompany) return { success: false as const, status: "FORBIDDEN", message: "Your active company membership is required." };
    const member = await p.WorkgroupMember.where({ workgroupId: task.assignedWorkgroupId, userCompanyId: userCompany.id, isActive: true }).first();
    const group = await p.Workgroup.where({ id: task.assignedWorkgroupId, companyId: input.companyId, isActive: true }).first();
    if (!member || !group) return { success: false as const, status: "FORBIDDEN", message: "Your active Workgroup membership is required." };
  }
  const result = await decideApprovalTask({ companyId: input.companyId, actorUserId: input.userId, taskId: input.taskId, decision: input.decision, comments: input.comments });
  if (result.success && result.data) {
    const cycle = await p.ApprovalCycle.where({ id: result.data.cycleId, companyId: input.companyId }).first();
    if (cycle?.documentType === "PURCHASE_REQUEST")
      // Keputusan sudah tersimpan; kegagalan sinkron dipulihkan saat halaman detail PR dibuka.
      await syncPurchaseRequestApprovalOutcome(input.companyId, cycle.documentId).catch(console.error);
    if (cycle?.documentType === "PURCHASE_REQUISITION")
      await syncPurchaseRequisitionApprovalOutcome(input.companyId, cycle.documentId).catch(console.error);
    if (cycle?.documentType === "PURCHASE_REQUISITION_AWARD")
      await syncAwardApprovalOutcome(input.companyId, cycle.documentId).catch(console.error);
    if (cycle?.documentType === "PURCHASE_ORDER")
      await syncPurchaseOrderApprovalOutcome(input.companyId, cycle.documentId).catch(console.error);
    if (cycle?.documentType === "PURCHASE_RECEIPT")
      await syncPurchaseReceiptApprovalOutcome(input.companyId, cycle.documentId).catch(console.error);
    if (cycle?.documentType === "AP_BILL")
      await syncApBillApprovalOutcome(input.companyId, cycle.documentId).catch(console.error);
  }
  return result;
}
