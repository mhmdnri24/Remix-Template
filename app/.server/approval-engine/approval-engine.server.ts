import { db } from "../../../src/prisma/db";
import type {
  ApprovalDecisionInput,
  ApprovalDocumentAdapter,
  ApprovalDocumentType,
  ApprovalEngineResult,
} from "./approval-engine.types";

const ACTIVE_CYCLE = "PENDING" as const;
const p = db.orm.public;
type Tx = any;
type JsonRecord = Record<string, any>;

class EngineError extends Error {
  constructor(
    readonly code:
      | "NOT_FOUND"
      | "FORBIDDEN"
      | "INVALID_CONFIGURATION"
      | "CONFLICT"
      | "INVALID_STATE",
    message: string,
  ) {
    super(message);
  }
}

function fail(code: EngineError["code"], message: string): never {
  throw new EngineError(code, message);
}

function asJson(value: unknown): any {
  return JSON.parse(JSON.stringify(value));
}

function getPath(source: unknown, path: string): unknown {
  const parts = path.split(".").filter(Boolean);
  if (
    !parts.length ||
    parts.some((part) =>
      ["__proto__", "prototype", "constructor"].includes(part),
    )
  ) {
    return undefined;
  }
  let current: any = source;
  for (const part of parts) {
    if (
      current === null ||
      current === undefined ||
      typeof current !== "object" ||
      !(part in current)
    )
      return undefined;
    current = current[part];
  }
  return current;
}

function comparable(value: unknown): unknown {
  if (value instanceof Date) return value.getTime();
  if (
    value &&
    typeof value === "object" &&
    "toNumber" in value &&
    typeof (value as any).toNumber === "function"
  ) {
    return (value as any).toNumber();
  }
  return value;
}

function compare(left: unknown, right: unknown): number | null {
  const a = comparable(left);
  const b = comparable(right);
  if (a === null || a === undefined || b === null || b === undefined)
    return null;
  if (typeof a === "number" && typeof b === "number")
    return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === "string" && typeof b === "string")
    return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === "boolean" && typeof b === "boolean")
    return a === b ? 0 : a ? 1 : -1;
  return null;
}

function evaluateCondition(
  condition: JsonRecord,
  fields: Record<string, unknown>,
): boolean {
  const actual = getPath(fields, condition.fieldCode);
  const expected = condition.value;

  console.log("[APPROVAL CONDITION DEBUG]", {
    fieldCode: condition.fieldCode,
    actual,
    expected,
    operator: condition.operator,
    actualType: typeof actual,
    expectedType: typeof expected,
  });

  switch (condition.operator) {
    case "IS_EMPTY":
      return (
        actual === null ||
        actual === undefined ||
        actual === "" ||
        (Array.isArray(actual) && actual.length === 0)
      );
    case "IS_NOT_EMPTY":
      return !(
        actual === null ||
        actual === undefined ||
        actual === "" ||
        (Array.isArray(actual) && actual.length === 0)
      );
    case "EQUALS":
      return Object.is(comparable(actual), comparable(expected));
    case "NOT_EQUALS":
      return !Object.is(comparable(actual), comparable(expected));
    case "GREATER_THAN": {
      const c = compare(actual, expected);
      return c !== null && c > 0;
    }
    case "GREATER_THAN_OR_EQUAL": {
      const c = compare(actual, expected);
      return c !== null && c >= 0;
    }
    case "LESS_THAN": {
      const c = compare(actual, expected);
      return c !== null && c < 0;
    }
    case "LESS_THAN_OR_EQUAL": {
      const c = compare(actual, expected);
      return c !== null && c <= 0;
    }
    case "IN":
      return (
        Array.isArray(expected) &&
        expected.some((v) => Object.is(comparable(actual), comparable(v)))
      );
    case "NOT_IN":
      return (
        Array.isArray(expected) &&
        !expected.some((v) => Object.is(comparable(actual), comparable(v)))
      );
    case "CONTAINS":
      return typeof actual === "string"
        ? actual.includes(String(expected ?? ""))
        : Array.isArray(actual)
          ? actual.some((v) => Object.is(comparable(v), comparable(expected)))
          : false;
    case "BETWEEN": {
      const lower = compare(actual, expected);
      const upper = compare(actual, condition.valueTo);
      return lower !== null && upper !== null && lower >= 0 && upper <= 0;
    }
    default:
      return false;
  }
}

function evaluateRule(
  rule: JsonRecord,
  fields: Record<string, unknown>,
): boolean {
  const conditions: JsonRecord[] = rule.conditions ?? [];
  if (conditions.length === 0) return rule.isDefault === true;
  const results = conditions.map((condition) =>
    evaluateCondition(condition, fields),
  );
  return rule.conditionLogic === "OR"
    ? results.some(Boolean)
    : results.every(Boolean);
}

async function assertActiveCompanyUser(
  tx: Tx,
  companyId: string,
  userId: string,
) {
  const user = await tx.orm.public.AppUser.where({ id: userId }).first();
  if (!user || user.status !== "ACTIVE")
    fail("FORBIDDEN", "User tidak aktif atau tidak ditemukan.");
  const membership = await tx.orm.public.UserCompany.where({
    userId,
    companyId,
    isActive: true,
  }).first();
  if (!membership)
    fail(
      "FORBIDDEN",
      "User tidak memiliki keanggotaan aktif pada company ini.",
    );
  return membership;
}

async function loadMapSnapshot(
  tx: Tx,
  companyId: string,
  documentType: ApprovalDocumentType,
  fields: Record<string, unknown>,
) {
  const setting = await tx.orm.public.ApprovalEntitySetting.where({
    companyId,
    documentType,
    isActive: true,
  }).first();
  if (!setting || !setting.requireApproval) return { required: false as const };
  if (!setting.approvalMapId)
    fail(
      "INVALID_CONFIGURATION",
      "Approval Setting aktif tidak memiliki Approval Map.",
    );

  const map = await tx.orm.public.ApprovalMap.where({
    id: setting.approvalMapId,
    companyId,
    documentType,
    isActive: true,
  }).first();
  if (!map)
    fail(
      "INVALID_CONFIGURATION",
      "Approval Map tidak ditemukan, tidak aktif, atau berbeda company/document type.",
    );

  const dbSteps = await tx.orm.public.ApprovalMapStep.where({
    approvalMapId: map.id,
    isActive: true,
  }).all();
  dbSteps.sort((a: any, b: any) => a.stepNumber - b.stepNumber);
  if (!dbSteps.length)
    fail("INVALID_CONFIGURATION", "Approval Map tidak memiliki Step aktif.");

  const steps: JsonRecord[] = [];
  for (const step of dbSteps) {
    const dbRules = await tx.orm.public.ApprovalMapRule.where({
      approvalMapStepId: step.id,
      isActive: true,
    }).all();
    dbRules.sort((a: any, b: any) => a.priority - b.priority);
    const rules: JsonRecord[] = [];
    for (const rule of dbRules) {
      const [conditions, approvers] = await Promise.all([
        tx.orm.public.ApprovalRuleCondition.where({
          approvalRuleId: rule.id,
        }).all(),
        tx.orm.public.ApprovalRuleApprover.where({
          approvalRuleId: rule.id,
        }).all(),
      ]);
      rules.push({
        ...rule,
        conditions: conditions.map((x: any) => ({ ...x })),
        approvers: approvers.map((x: any) => ({ ...x })),
      });
    }

    console.dir(
  rules.map((rule) => ({
    name: rule.name,
    isActive: rule.isActive,
    conditionLogic: rule.conditionLogic,
    isDefault: rule.isDefault,
    conditions: rule.conditions.map((condition: any) => ({
      fieldCode: condition.fieldCode,
      operator: condition.operator,
      value: condition.value,
      valueTo: condition.valueTo,
      actual: getPath(fields, condition.fieldCode),
      result: evaluateCondition(condition, fields),
    })),
    ruleResult: evaluateRule(rule, fields),
  })),
  { depth: null },
);

    const selected = rules.find((rule) => evaluateRule(rule, fields));

    console.log("[APPROVAL RULE DEBUG]", {
  step: step.name,
  rules: rules.map((rule) => ({
    name: rule.name,
    conditionLogic: rule.conditionLogic,
    isDefault: rule.isDefault,
    conditions: rule.conditions.map((condition: JsonRecord) => ({
      fieldCode: condition.fieldCode,
      operator: condition.operator,
      value: condition.value,
      actualValue: getPath(fields, condition.fieldCode),
      matched: evaluateCondition(condition, fields),
    })),
  })),
});
    if (!selected) {
      if (step.skipIfNoMatchingRule) {
        steps.push({
          id: step.id,
          stepNumber: step.stepNumber,
          name: step.name,
          description: step.description,
          approvalMode: step.approvalMode,
          skipIfNoMatchingRule: step.skipIfNoMatchingRule,
          skipped: true,
          rules: rules.map((rule) => ({
            id: rule.id,
            name: rule.name,
            priority: rule.priority,
            conditionLogic: rule.conditionLogic,
            isDefault: rule.isDefault,
            conditions: rule.conditions,
            approvers: rule.approvers,
          })),
          targets: [],
        });
        continue;
      }
      fail(
        "INVALID_CONFIGURATION",
        `Tidak ada Rule yang cocok pada Step ${step.stepNumber} (${step.name}).`,
      );
    }
    if (!selected.approvers.length)
      fail(
        "INVALID_CONFIGURATION",
        `Rule "${selected.name}" tidak memiliki approver.`,
      );

    const targets: JsonRecord[] = [];
    for (const approver of selected.approvers) {
      if (approver.approverType === "USER") {
        if (!approver.userId)
          fail(
            "INVALID_CONFIGURATION",
            `Approver USER pada Rule "${selected.name}" tidak memiliki userId.`,
          );
        const user = await tx.orm.public.AppUser.where({
          id: approver.userId,
        }).first();
        const membership = await tx.orm.public.UserCompany.where({
          userId: approver.userId,
          companyId,
          isActive: true,
        }).first();
        if (!user || user.status !== "ACTIVE" || !membership) {
          fail(
            "INVALID_CONFIGURATION",
            `Approver user ${approver.userId} tidak aktif atau bukan anggota company.`,
          );
        }
        targets.push({
          approverType: "USER",
          userId: user.id,
          userCompanyId: membership.id,
          fullName: user.fullName,
        });
      } else if (approver.approverType === "WORKGROUP") {
        if (!approver.workgroupId)
          fail(
            "INVALID_CONFIGURATION",
            `Approver WORKGROUP pada Rule "${selected.name}" tidak memiliki workgroupId.`,
          );
        const group = await tx.orm.public.Workgroup.where({
          id: approver.workgroupId,
          companyId,
          isActive: true,
        }).first();
        if (!group)
          fail(
            "INVALID_CONFIGURATION",
            `Workgroup ${approver.workgroupId} tidak aktif atau berbeda company.`,
          );
        const links = await tx.orm.public.WorkgroupMember.where({
          workgroupId: group.id,
          isActive: true,
        }).all();
        const members: JsonRecord[] = [];
        for (const link of links) {
          const membership = await tx.orm.public.UserCompany.where({
            id: link.userCompanyId,
            companyId,
            isActive: true,
          }).first();
          if (!membership) continue;
          const user = await tx.orm.public.AppUser.where({
            id: membership.userId,
          }).first();
          if (user?.status === "ACTIVE")
            members.push({
              userId: user.id,
              userCompanyId: membership.id,
              fullName: user.fullName,
            });
        }
        if (!members.length)
          fail(
            "INVALID_CONFIGURATION",
            `Workgroup "${group.name}" tidak memiliki anggota aktif pada company ini.`,
          );
        targets.push({
          approverType: "WORKGROUP",
          workgroupId: group.id,
          workgroupCode: group.code,
          workgroupName: group.name,
          workgroupMode: approver.workgroupMode,
          members,
        });
      } else {
        fail(
          "INVALID_CONFIGURATION",
          `Approver type tidak dikenal pada Rule "${selected.name}".`,
        );
      }
    }

    steps.push({
      id: step.id,
      stepNumber: step.stepNumber,
      name: step.name,
      description: step.description,
      approvalMode: step.approvalMode,
      skipIfNoMatchingRule: step.skipIfNoMatchingRule,
      skipped: false,
      rules: rules.map((rule) => ({
        id: rule.id,
        name: rule.name,
        priority: rule.priority,
        conditionLogic: rule.conditionLogic,
        isDefault: rule.isDefault,
        conditions: rule.conditions,
        approvers: rule.approvers,
      })),
      selectedRule: {
        id: selected.id,
        name: selected.name,
        priority: selected.priority,
        conditionLogic: selected.conditionLogic,
        conditions: selected.conditions,
      },
      targets,
    });
  }

  return {
    required: true as const,
    map: {
      id: map.id,
      code: map.code,
      name: map.name,
      version: map.version,
      documentType: map.documentType,
      returnTarget: map.returnTarget,
    },
    steps,
  };
}

async function writeHistory(
  tx: Tx,
  cycleId: string,
  actorUserId: string | null,
  action: string,
  description: string,
  details?: unknown,
) {
  await tx.orm.public.ApprovalHistory.create({
    approvalCycleId: cycleId,
    actorUserId,
    action: action as any,
    description,
    details: details === undefined ? null : asJson(details),
  });
}

async function createStepTasks(
  tx: Tx,
  cycle: JsonRecord,
  snapshot: JsonRecord,
  fromStepNumber: number,
): Promise<"PENDING" | "APPROVED"> {
  const steps: JsonRecord[] = snapshot.steps;
  for (const step of steps
    .filter((x) => x.stepNumber >= fromStepNumber)
    .sort((a, b) => a.stepNumber - b.stepNumber)) {
    if (step.skipped) {
      await writeHistory(
        tx,
        cycle.id,
        null,
        "STEP_COMPLETED",
        `Step ${step.stepNumber} dilewati karena tidak ada Rule yang cocok.`,
        { stepNumber: step.stepNumber, skipped: true },
      );
      continue;
    }
    await tx.orm.public.ApprovalCycle.where({
      id: cycle.id,
      companyId: cycle.companyId,
    }).updateFirst({ currentStepNumber: step.stepNumber });
    await writeHistory(
      tx,
      cycle.id,
      null,
      "STEP_STARTED",
      `Step ${step.stepNumber}: ${step.name} dimulai.`,
      { stepNumber: step.stepNumber, approvalMode: step.approvalMode },
    );
    for (const target of step.targets as JsonRecord[]) {
      const taskSnapshot = {
        version: 1,
        step: {
          id: step.id,
          stepNumber: step.stepNumber,
          name: step.name,
          approvalMode: step.approvalMode,
        },
        target,
        selectedRule: step.selectedRule,
      };
      const task = await tx.orm.public.ApprovalTask.create({
        approvalCycleId: cycle.id,
        stepNumber: step.stepNumber,
        stepName: step.name,
        stepApprovalMode: step.approvalMode,
        approverType: target.approverType,
        assignedUserId: target.approverType === "USER" ? target.userId : null,
        assignedWorkgroupId:
          target.approverType === "WORKGROUP" ? target.workgroupId : null,
        workgroupMode:
          target.approverType === "WORKGROUP" ? target.workgroupMode : null,
        status: "PENDING",
        snapshot: asJson(taskSnapshot),
      });
      await writeHistory(
        tx,
        cycle.id,
        null,
        "TASK_ASSIGNED",
        `Task Step ${step.stepNumber} diberikan kepada ${target.approverType === "USER" ? target.fullName : target.workgroupName}.`,
        {
          taskId: task.id,
          stepNumber: step.stepNumber,
          target: taskSnapshot.target,
        },
      );
    }
    return "PENDING";
  }
  return "APPROVED";
}

/** Start a new generic approval cycle. Company/document ownership is verified by adapter. */
export async function submitForApproval(input: {
  companyId: string;
  actorUserId: string;
  documentType: ApprovalDocumentType;
  documentId: string;
  adapter: ApprovalDocumentAdapter;
}): Promise<ApprovalEngineResult<{ cycleId: string; cycleNumber: number }>> {
  try {
    const result = await db.transaction(async (tx) => {
      // Serializes cycle-number allocation and prevents concurrent active cycles for this document.
      const company = await tx.orm.public.Company.where({ id: input.companyId })
        .forUpdate()
        .first();
      if (!company) fail("NOT_FOUND", "Company tidak ditemukan.");
      await assertActiveCompanyUser(tx, input.companyId, input.actorUserId);
      const document = await input.adapter.load(tx, {
        documentType: input.documentType,
        documentId: input.documentId,
        companyId: input.companyId,
      });
      console.log("[APPROVAL DOCUMENT FIELDS]", {
  documentType: input.documentType,
  documentId: input.documentId,
  fields: document?.fields,
});
      if (!document)
        fail("NOT_FOUND", "Dokumen tidak ditemukan pada company ini.");
      if (document.companyId !== input.companyId)
        fail("FORBIDDEN", "Dokumen berada di luar company aktif.");

      const snapshot = await loadMapSnapshot(
        tx,
        input.companyId,
        input.documentType,
        document.fields,
      );
      if (!snapshot.required) return { status: "NOT_REQUIRED" as const };
      const active = await tx.orm.public.ApprovalCycle.where({
        companyId: input.companyId,
        documentType: input.documentType,
        documentId: input.documentId,
        status: ACTIVE_CYCLE,
      }).first();
      if (active)
        fail(
          "CONFLICT",
          "Dokumen masih memiliki Approval Cycle yang berjalan.",
        );
      const previous = await tx.orm.public.ApprovalCycle.where({
        companyId: input.companyId,
        documentType: input.documentType,
        documentId: input.documentId,
      }).all();
      const cycleNumber =
        previous.reduce((max, row) => Math.max(max, row.cycleNumber), 0) + 1;
      const cycle = await tx.orm.public.ApprovalCycle.create({
        companyId: input.companyId,
        documentType: input.documentType,
        documentId: input.documentId,
        approvalMapId: snapshot.map.id,
        mapVersion: snapshot.map.version,
        cycleNumber,
        currentStepNumber: 1,
        status: "PENDING",
        submittedById: input.actorUserId,
        snapshot: asJson(snapshot),
      });
      await writeHistory(
        tx,
        cycle.id,
        input.actorUserId,
        "SUBMITTED",
        "Dokumen diajukan untuk approval.",
        {
          documentType: input.documentType,
          documentId: input.documentId,
          cycleNumber,
          mapVersion: snapshot.map.version,
        },
      );
      const next = await createStepTasks(tx, cycle, snapshot, 1);
      if (next === "APPROVED") {
        await tx.orm.public.ApprovalCycle.where({ id: cycle.id }).updateFirst({
          status: "APPROVED",
          completedAt: new Date(),
        });
        await writeHistory(
          tx,
          cycle.id,
          null,
          "APPROVED",
          "Approval selesai tanpa task aktif.",
        );
      }
      return { status: next, cycleId: cycle.id, cycleNumber };
    });
    return result.status === "NOT_REQUIRED"
      ? {
          success: true,
          status: "NOT_REQUIRED",
          message: "Approval tidak diwajibkan untuk document type ini.",
        }
      : {
          success: true,
          status: result.status,
          data: { cycleId: result.cycleId!, cycleNumber: result.cycleNumber! },
        };
  } catch (error) {
    return toResult(error);
  }
}

function toResult(error: unknown): ApprovalEngineResult<never> {
  if (error instanceof EngineError)
    return { success: false, status: error.code, message: error.message };
  const e = error as { code?: string; message?: string };
  if (e?.code === "P2002" || e?.code === "23505")
    return {
      success: false,
      status: "CONFLICT",
      message:
        "Operasi bertabrakan dengan proses lain. Muat ulang status approval.",
    };
  return {
    success: false,
    status: "INVALID_STATE",
    message: e?.message ?? "Approval Engine gagal memproses permintaan.",
  };
}

/** Record one decision. All decision, task, cycle and history mutations commit atomically. */
export async function decideApprovalTask(input: {
  companyId: string;
  actorUserId: string;
  taskId: string;
  decision: ApprovalDecisionInput;
  comments?: string | null;
}): Promise<
  ApprovalEngineResult<{
    cycleId: string;
    taskId: string;
    cycleStatus: string;
    taskStatus: string;
  }>
> {
  try {
    const data = await db.transaction(async (tx) => {
      const taskRef = await tx.orm.public.ApprovalTask.where({
        id: input.taskId,
      }).first();
      if (!taskRef) fail("NOT_FOUND", "Approval Task tidak ditemukan.");
      const cycle = await tx.orm.public.ApprovalCycle.where({
        id: taskRef.approvalCycleId,
        companyId: input.companyId,
      })
        .forUpdate()
        .first();
      if (!cycle)
        fail("NOT_FOUND", "Approval Cycle tidak ditemukan pada company aktif.");
      await assertActiveCompanyUser(tx, input.companyId, input.actorUserId);
      const task = await tx.orm.public.ApprovalTask.where({
        id: input.taskId,
        approvalCycleId: cycle.id,
      })
        .forUpdate()
        .first();
      if (!task)
        fail("NOT_FOUND", "Approval Task tidak ditemukan pada cycle ini.");
      const priorDecision = await tx.orm.public.ApprovalDecision.where({
        approvalTaskId: task.id,
        actorUserId: input.actorUserId,
      }).first();
      if (priorDecision) {
        if (priorDecision.decision !== input.decision)
          fail(
            "CONFLICT",
            "User sudah memberikan keputusan berbeda untuk task ini.",
          );
        // Safe retry: return the persisted outcome without creating duplicate history or mutations.
        return {
          cycleId: cycle.id,
          taskId: task.id,
          cycleStatus: cycle.status,
          taskStatus: task.status,
        };
      }
      if (cycle.status !== "PENDING" || task.status !== "PENDING")
        fail(
          "INVALID_STATE",
          "Approval Cycle atau Task sudah tidak menunggu keputusan.",
        );
      const taskSnapshot = (task.snapshot ?? {}) as JsonRecord;
      const target = taskSnapshot.target as JsonRecord | undefined;
      if (!target)
        fail(
          "INVALID_CONFIGURATION",
          "Snapshot Approval Task tidak memiliki target approver.",
        );

      if (task.approverType === "USER") {
        if (
          task.assignedUserId !== input.actorUserId ||
          target.userId !== input.actorUserId
        )
          fail(
            "FORBIDDEN",
            "Task ini tidak ditugaskan kepada user yang sedang login.",
          );
      } else {
        const member = (target.members ?? []).some(
          (x: JsonRecord) => x.userId === input.actorUserId,
        );
        if (!member)
          fail(
            "FORBIDDEN",
            "User bukan anggota workgroup yang tercatat pada snapshot task ini.",
          );
      }

      await tx.orm.public.ApprovalDecision.create({
        approvalTaskId: task.id,
        actorUserId: input.actorUserId,
        decision: input.decision,
        comments: input.comments?.trim() || null,
      });

      if (input.decision === "REJECT") {
        await tx.orm.public.ApprovalTask.where({ id: task.id }).updateFirst({
          status: "REJECTED",
          completedAt: new Date(),
        });
        await writeHistory(
          tx,
          cycle.id,
          input.actorUserId,
          "TASK_COMPLETED",
          "Task selesai dengan keputusan REJECT.",
          {
            taskId: task.id,
            decision: input.decision,
            comments: input.comments ?? null,
          },
        );
        const pending = await tx.orm.public.ApprovalTask.where({
          approvalCycleId: cycle.id,
          status: "PENDING",
        }).all();
        for (const other of pending)
          await tx.orm.public.ApprovalTask.where({ id: other.id }).updateFirst({
            status: "CANCELLED",
            completedAt: new Date(),
          });
        await tx.orm.public.ApprovalCycle.where({ id: cycle.id }).updateFirst({
          status: "REJECTED",
          completedAt: new Date(),
        });
        await writeHistory(
          tx,
          cycle.id,
          input.actorUserId,
          "REJECTED",
          "Approval ditolak.",
          { taskId: task.id },
        );
        return {
          cycleId: cycle.id,
          taskId: task.id,
          cycleStatus: "REJECTED",
          taskStatus: "REJECTED",
        };
      }

      if (input.decision === "RETURN") {
        await tx.orm.public.ApprovalTask.where({ id: task.id }).updateFirst({
          status: "RETURNED",
          completedAt: new Date(),
        });
        await writeHistory(
          tx,
          cycle.id,
          input.actorUserId,
          "TASK_COMPLETED",
          "Task selesai dengan keputusan RETURN.",
          {
            taskId: task.id,
            decision: input.decision,
            comments: input.comments ?? null,
          },
        );
        const snapshot = cycle.snapshot as JsonRecord;
        let returnedToUserId = cycle.submittedById;
        if (
          snapshot.map?.returnTarget === "PREVIOUS_STEP_APPROVER" &&
          task.stepNumber > 1
        ) {
          const priorTasks = await tx.orm.public.ApprovalTask.where({
            approvalCycleId: cycle.id,
          }).all();
          const previousStep = Math.max(
            0,
            ...priorTasks
              .filter(
                (x) =>
                  x.stepNumber < task.stepNumber && x.status === "APPROVED",
              )
              .map((x) => x.stepNumber),
          );
          if (previousStep > 0) {
            const previousDecisions = [];
            for (const prior of priorTasks.filter(
              (x) => x.stepNumber === previousStep,
            )) {
              const decisions = await tx.orm.public.ApprovalDecision.where({
                approvalTaskId: prior.id,
                decision: "APPROVE",
              }).all();
              previousDecisions.push(...decisions);
            }
            if (previousDecisions.length)
              returnedToUserId = previousDecisions.sort(
                (a, b) => b.decidedAt.getTime() - a.decidedAt.getTime(),
              )[0]!.actorUserId;
          }
        }
        const pending = await tx.orm.public.ApprovalTask.where({
          approvalCycleId: cycle.id,
          status: "PENDING",
        }).all();
        for (const other of pending)
          await tx.orm.public.ApprovalTask.where({ id: other.id }).updateFirst({
            status: "CANCELLED",
            completedAt: new Date(),
          });
        await tx.orm.public.ApprovalCycle.where({ id: cycle.id }).updateFirst({
          status: "RETURNED",
          completedAt: new Date(),
          returnedToUserId,
          returnedAt: new Date(),
        });
        await writeHistory(
          tx,
          cycle.id,
          input.actorUserId,
          "RETURNED",
          "Dokumen dikembalikan untuk perbaikan.",
          {
            taskId: task.id,
            returnedToUserId,
            returnTarget: snapshot.map?.returnTarget ?? "SUBMITTER",
          },
        );
        return {
          cycleId: cycle.id,
          taskId: task.id,
          cycleStatus: "RETURNED",
          taskStatus: "RETURNED",
        };
      }

      // APPROVE: Workgroup completion is evaluated within its own task first.
      const decisions = await tx.orm.public.ApprovalDecision.where({
        approvalTaskId: task.id,
        decision: "APPROVE",
      }).all();
      const taskDone =
        task.approverType === "USER"
          ? decisions.some((x) => x.actorUserId === input.actorUserId)
          : task.workgroupMode === "ANY_MEMBER"
            ? decisions.length >= 1
            : (target.members as JsonRecord[]).every((member) =>
                decisions.some((x) => x.actorUserId === member.userId),
              );
      if (taskDone) {
        await tx.orm.public.ApprovalTask.where({ id: task.id }).updateFirst({
          status: "APPROVED",
          completedAt: new Date(),
        });
        await writeHistory(
          tx,
          cycle.id,
          input.actorUserId,
          "TASK_COMPLETED",
          "Task selesai dengan keputusan APPROVE.",
          {
            taskId: task.id,
            decision: input.decision,
            comments: input.comments ?? null,
          },
        );
      }

      const sameStep = await tx.orm.public.ApprovalTask.where({
        approvalCycleId: cycle.id,
        stepNumber: task.stepNumber,
      }).all();
      const stepMode = task.stepApprovalMode;
      const approvedCount = sameStep.filter((x) =>
        x.id === task.id ? taskDone : x.status === "APPROVED",
      ).length;
      const stepDone =
        stepMode === "ANY"
          ? approvedCount >= 1
          : sameStep.every((x) =>
              x.id === task.id ? taskDone : x.status === "APPROVED",
            );
      if (stepDone) {
        for (const other of sameStep) {
          if (other.id !== task.id && other.status === "PENDING")
            await tx.orm.public.ApprovalTask.where({
              id: other.id,
            }).updateFirst({ status: "CANCELLED", completedAt: new Date() });
        }
        await writeHistory(
          tx,
          cycle.id,
          input.actorUserId,
          "STEP_COMPLETED",
          `Step ${task.stepNumber} selesai.`,
          { stepNumber: task.stepNumber, approvalMode: stepMode },
        );
        const snapshot = cycle.snapshot as JsonRecord;
        const next = await createStepTasks(
          tx,
          cycle,
          snapshot,
          task.stepNumber + 1,
        );
        if (next === "APPROVED") {
          await tx.orm.public.ApprovalCycle.where({ id: cycle.id }).updateFirst(
            { status: "APPROVED", completedAt: new Date() },
          );
          await writeHistory(
            tx,
            cycle.id,
            input.actorUserId,
            "APPROVED",
            "Seluruh approval selesai.",
          );
          return {
            cycleId: cycle.id,
            taskId: task.id,
            cycleStatus: "APPROVED",
            taskStatus: taskDone ? "APPROVED" : "PENDING",
          };
        }
      }
      return {
        cycleId: cycle.id,
        taskId: task.id,
        cycleStatus: "PENDING",
        taskStatus: taskDone ? "APPROVED" : "PENDING",
      };
    });
    return { success: true, status: data.cycleStatus, data };
  } catch (error) {
    return toResult(error);
  }
}
