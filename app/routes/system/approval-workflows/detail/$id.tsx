import { useState, type ReactNode } from "react";
import { Form, Link, useLoaderData, useActionData, useNavigation } from "react-router";
import {
  Check, ChevronRight, GitBranch, Pencil, Plus, Save, Send, Trash2, UserRound, UsersRound,
} from "lucide-react";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { useCan } from "~/components/auth/Can";
import { requirePermission } from "~/.server/session";
import { getMap, mutateConfig, getApproverOptions } from "../approval-workflow.server";
import { OPERATORS, type ApprovalMapData } from "../types/approval-workflow.types";

export async function loader({ request, params }: { request: Request; params: { id: string } }) {
  const user = await requirePermission(request, "system.approval_workflows:view");
  if (!user.companyId) throw new Response("Company not configured", { status: 400 });
  const [map, options] = await Promise.all([
    getMap(user.companyId, params.id),
    getApproverOptions(user.companyId),
  ]);
  if (!map) throw new Response("Approval Map not found", { status: 404 });
  return { map, options };
}

export async function action({ request, params }: { request: Request; params: { id: string } }) {
  const fd = await request.formData();
  fd.set("mapId", params.id);
  const intent = String(fd.get("intent") ?? "");
  const permission =
    intent === "map-delete"
      ? "system.approval_workflows:delete"
      : "system.approval_workflows:update";
  const user = await requirePermission(request, permission);
  if (!user.companyId) return { success: false, message: "Active company is not configured." };
  if (intent === "map-delete") {
    const { deleteMap } = await import("../approval-workflow.server");
    return deleteMap(user.companyId, params.id);
  }
  return mutateConfig(user.companyId, fd);
}

export function meta() {
  return [{ title: "Approval Map Detail | System" }];
}

type Step = ApprovalMapData["steps"][number];
type Rule = Step["rules"][number];
type Option = { id: string; label: string };
type Selection = { stepId?: string; ruleId?: string; adding?: "step" | "rule" };

const input =
  "h-8 w-full min-w-0 rounded-sm border border-[#c3cbd3] bg-white px-2 text-[13px] text-[#1f2933] outline-none focus:border-[#027acc] focus:ring-2 focus:ring-[#027acc]/20 disabled:bg-[#f4f5f7]";
const btn =
  "inline-flex h-8 items-center gap-1.5 rounded-sm border border-[#c3cbd3] bg-white px-3 text-[13px] font-medium text-[#1f2933] hover:bg-[#eef6fc] focus-visible:ring-2 focus-visible:ring-[#027acc] disabled:opacity-50";
const primary = `${btn} !border-[#027acc] !bg-[#027acc] !text-white hover:!bg-[#0268ad]`;
const danger = `${btn} !text-[#b42318] hover:!bg-[#fef3f2]`;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid items-center gap-1 sm:grid-cols-[130px_1fr]">
      <span className="text-[13px] text-[#5f6b7a]">{label}</span>
      {children}
    </label>
  );
}

function Hidden({ values }: { values: Record<string, string> }) {
  return (
    <>
      {Object.entries(values).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </>
  );
}

function DeleteButton({ values, label, confirmText, busy }: {
  values: Record<string, string>; label: string; confirmText: string; busy: boolean;
}) {
  return (
    <Form method="post" onSubmit={(e) => { if (!window.confirm(confirmText)) e.preventDefault(); }}>
      <Hidden values={values} />
      <button className={danger} disabled={busy} aria-label={label}>
        <Trash2 size={14} /> {label}
      </button>
    </Form>
  );
}

function StepEditor({ step, nextNumber, canEdit, busy }: {
  step?: Step; nextNumber: number; canEdit: boolean; busy: boolean;
}) {
  return (
    <Form method="post">
      <Hidden values={{ intent: "step-save", stepId: step?.id ?? "" }} />
      <fieldset disabled={!canEdit} className="grid gap-x-8 gap-y-3 xl:grid-cols-2">
        <Field label="Step number">
          <input className={input} name="stepNumber" type="number" min={1} required defaultValue={step?.stepNumber ?? nextNumber} />
        </Field>
        <Field label="Step name">
          <input className={input} name="name" required maxLength={150} placeholder="Department Approval" defaultValue={step?.name} />
        </Field>
        <Field label="Approval mode">
          <select className={input} name="approvalMode" defaultValue={step?.approvalMode ?? "ANY"}>
            <option value="ANY">Any approver</option>
            <option value="ALL">All approvers</option>
          </select>
        </Field>
        <Field label="If no rule matches">
          <select className={input} name="skipIfNoMatchingRule" defaultValue={String(step?.skipIfNoMatchingRule ?? false)}>
            <option value="false">Do not skip</option>
            <option value="true">Skip this step</option>
          </select>
        </Field>
        <Field label="Status">
          <select className={input} name="isActive" defaultValue={String(step?.isActive ?? true)}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </Field>
        <Field label="Description">
          <input className={input} name="description" defaultValue={step?.description ?? ""} />
        </Field>
      </fieldset>
      {canEdit && (
        <div className="mt-4 flex justify-end">
          <button className={primary} disabled={busy}><Save size={14} /> Save step</button>
        </div>
      )}
    </Form>
  );
}

function RuleSettings({ step, rule, canEdit, busy }: {
  step: Step; rule?: Rule; canEdit: boolean; busy: boolean;
}) {
  const nextPriority = Math.max(0, ...step.rules.map((r) => r.priority)) + 1;
  return (
    <Form method="post">
      <Hidden values={{ intent: "rule-save", stepId: step.id, ruleId: rule?.id ?? "" }} />
      <fieldset disabled={!canEdit} className="grid gap-x-8 gap-y-3 xl:grid-cols-2">
        <Field label="Rule name">
          <input className={input} name="name" required maxLength={150} defaultValue={rule?.name} />
        </Field>
        <Field label="Priority">
          <input className={input} name="priority" type="number" min={1} required defaultValue={rule?.priority ?? nextPriority} />
        </Field>
        <Field label="Rule type">
          <select className={input} name="isDefault" defaultValue={String(rule?.isDefault ?? false)}>
            <option value="false">Conditional</option>
            <option value="true">Default rule</option>
          </select>
        </Field>
        <Field label="Status">
          <select className={input} name="isActive" defaultValue={String(rule?.isActive ?? true)}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </Field>
      </fieldset>
      {canEdit && (
        <div className="mt-4 flex justify-end">
          <button className={primary} disabled={busy}><Save size={14} /> Save rule</button>
        </div>
      )}
    </Form>
  );
}

const conditionCols = "grid gap-2 lg:grid-cols-[1.3fr_1.2fr_1fr_1fr_150px] lg:items-center";
const show = (v: unknown) => (v === null || v === undefined ? "" : JSON.stringify(v));

function Conditions({ step, rule, canEdit, busy }: {
  step: Step; rule: Rule; canEdit: boolean; busy: boolean;
}) {
  const base = { stepId: step.id, ruleId: rule.id };
  const rows: (Rule["conditions"][number] | null)[] = canEdit ? [...rule.conditions, null] : rule.conditions;
  return (
    <div>
      <div className={`${conditionCols} hidden border-b border-[#d8dde3] bg-[#f3f5f7] px-2 py-2 text-xs font-semibold text-[#5f6b7a] lg:grid`}>
        <span>Field</span><span>Condition</span><span>Value</span><span>Value 2</span><span />
      </div>
      {rows.map((c) => (
        <div key={c?.id ?? `new-${rule.conditions.length}`} className={`flex items-start gap-2 border-b border-[#e6e9ed] p-2 ${c ? "" : "bg-[#f7fbfe]"}`}>
          <Form method="post" className={`${conditionCols} flex-1`}>
            <Hidden values={{ ...base, intent: "condition-save", conditionId: c?.id ?? "" }} />
            <input className={input} name="fieldCode" aria-label="Field" required disabled={!canEdit} placeholder="document.amount" defaultValue={c?.fieldCode} />
            <select className={input} name="operator" aria-label="Condition" disabled={!canEdit} defaultValue={c?.operator ?? "EQUALS"}>
              {OPERATORS.map((o) => <option key={o} value={o}>{o.replaceAll("_", " ")}</option>)}
            </select>
            <input className={input} name="value" aria-label="Value" disabled={!canEdit} placeholder='5000000 or "IT"' defaultValue={show(c?.value)} />
            <input className={input} name="valueTo" aria-label="Value 2" disabled={!canEdit} placeholder="BETWEEN only" defaultValue={show(c?.valueTo)} />
            {canEdit && (
              <button className={c ? btn : primary} disabled={busy}>
                {c ? <><Save size={14} /> Update</> : <><Plus size={14} /> Add</>}
              </button>
            )}
          </Form>
          {canEdit && (
            <div className="w-24">
              {c && <DeleteButton values={{ ...base, intent: "condition-delete", conditionId: c.id }} label="Delete" confirmText="Delete this condition?" busy={busy} />}
            </div>
          )}
        </div>
      ))}
      <p className="px-2 pt-2 text-xs text-[#5f6b7a]">
        All conditions must be true (AND). Put text in quotes; numbers need none.
      </p>
    </div>
  );
}

function Approvers({ step, rule, users, workgroups, canEdit, busy }: {
  step: Step; rule: Rule; users: Option[]; workgroups: Option[]; canEdit: boolean; busy: boolean;
}) {
  const [type, setType] = useState<"USER" | "WORKGROUP">("USER");
  const base = { stepId: step.id, ruleId: rule.id };
  const isUser = type === "USER";
  return (
    <div>
      {rule.approvers.length === 0 && (
        <p className="p-4 text-center text-[13px] text-[#5f6b7a]">No approvers yet. Add a user or a workgroup.</p>
      )}
      {rule.approvers.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-3 border-b border-[#e6e9ed] px-2 py-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e5f2fb] text-[#027acc]">
            {a.approverType === "USER" ? <UserRound size={15} /> : <UsersRound size={15} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold">{a.label}</span>
            <span className="text-xs text-[#5f6b7a]">
              {a.approverType === "USER" ? "User" : `Workgroup, ${a.workgroupMode === "ALL_MEMBERS" ? "all members" : "any member"}`}
            </span>
          </span>
          {canEdit && (
            <DeleteButton values={{ ...base, intent: "approver-delete", approverId: a.id }} label="Remove" confirmText={`Remove ${a.label}?`} busy={busy} />
          )}
        </div>
      ))}
      {canEdit && (
        <Form method="post" key={rule.approvers.length} className="mt-3 grid gap-3 bg-[#f7fbfe] p-3 xl:grid-cols-2">
          <Hidden values={{ ...base, intent: "approver-add" }} />
          <Field label="Approver type">
            <select className={input} name="approverType" value={type} onChange={(e) => setType(e.target.value as "USER" | "WORKGROUP")}>
              <option value="USER">User</option>
              <option value="WORKGROUP">Workgroup</option>
            </select>
          </Field>
          <Field label={isUser ? "User" : "Workgroup"}>
            <select key={type} className={input} name={isUser ? "userId" : "workgroupId"} required>
              <option value="">Select…</option>
              {(isUser ? users : workgroups).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </Field>
          {isUser ? (
            <input type="hidden" name="workgroupMode" value="ANY_MEMBER" />
          ) : (
            <Field label="Who approves">
              <select className={input} name="workgroupMode">
                <option value="ANY_MEMBER">Any member</option>
                <option value="ALL_MEMBERS">All members</option>
              </select>
            </Field>
          )}
          <div className="flex justify-end xl:col-start-2">
            <button className={primary} disabled={busy}><Plus size={14} /> Add approver</button>
          </div>
        </Form>
      )}
    </div>
  );
}

export default function ApprovalMapDetail() {
  const data = useLoaderData<typeof loader>();
  const map = data.map as unknown as ApprovalMapData;
  const { users, workgroups } = data.options;
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  const { can } = useCan();
  const canEdit = can("system.approval_workflows:update");
  const [sel, setSel] = useState<Selection>({});
  const [tab, setTab] = useState<"conditions" | "approvers" | "settings">("conditions");

  const addingStep = canEdit && (sel.adding === "step" || map.steps.length === 0);
  const step = addingStep ? undefined : (map.steps.find((s) => s.id === sel.stepId) ?? map.steps[0]);
  const rule = step?.rules.find((r) => r.id === sel.ruleId);
  const addingRule = canEdit && sel.adding === "rule" && !!step;
  const nextNumber = Math.max(0, ...map.steps.map((s) => s.stepNumber)) + 1;

  const summary = [
    ["Map code", map.code],
    ["Document type", map.documentType.replaceAll("_", " ")],
    ["Return target", map.returnTarget.replaceAll("_", " ")],
    ["Version", String(map.version)],
    ["Description", map.description || "-"],
  ];

  const treeItem = (active: boolean) =>
    `flex w-full items-center gap-2 border-l-[3px] px-3 py-2 text-left text-[13px] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#027acc] ${
      active ? "border-[#027acc] bg-[#e5f2fb] font-semibold" : "border-transparent hover:bg-[#f3f5f7]"
    }`;

  return (
    <div className="hz-root space-y-3 text-[#1f2933]">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "System" },
          { label: "Approval Workflows", to: "/system/approval-workflows" },
          { label: map.code },
        ]}
      />

      <header className="overflow-hidden border border-[#d8dde3] bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#d8dde3] border-t-4 border-t-[#027acc] px-4 py-3">
          <h1 className="text-xl font-semibold">{map.name}</h1>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${map.isActive ? "bg-[#e3f5e8] text-[#1b6e35]" : "bg-[#eceff2] text-[#5f6b7a]"}`}>
            {map.isActive ? "Active" : "Inactive"}
          </span>
          <div className="ml-auto flex gap-2">
            {canEdit && (
              <>
                <Link to={`/system/approval-workflows/edit/${map.id}`} className={btn}>
                  <Pencil size={14} /> Edit map
                </Link>
                <button type="button" className={primary} onClick={() => setSel({ adding: "step" })}>
                  <Plus size={14} /> Add step
                </button>
              </>
            )}
          </div>
        </div>
        <dl className="grid gap-x-8 gap-y-2 px-4 py-3 text-[13px] md:grid-cols-2 xl:grid-cols-3">
          {summary.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[120px_1fr] border-b border-dotted border-[#d8dde3] pb-1">
              <dt className="text-[#5f6b7a]">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {/* Alur approval */}
        <div className="flex items-center gap-2 overflow-x-auto border-t border-[#d8dde3] bg-[#14344f] px-4 py-3 text-[13px] text-white">
          <span className="flex shrink-0 items-center gap-1.5"><Send size={14} /> Submitted</span>
          {map.steps.filter((s) => s.isActive).map((s) => (
            <div key={s.id} className="flex shrink-0 items-center gap-2">
              <ChevronRight size={16} className="opacity-60" />
              <button
                type="button"
                onClick={() => setSel({ stepId: s.id })}
                className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${step?.id === s.id ? "bg-white text-[#14344f]" : "bg-white/15 hover:bg-white/25"}`}
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[#027acc] text-xs font-bold text-white">{s.stepNumber}</span>
                {s.name}
              </button>
            </div>
          ))}
          <ChevronRight size={16} className="shrink-0 opacity-60" />
          <span className="flex shrink-0 items-center gap-1.5 text-[#8fe3a7]"><Check size={15} /> Approved</span>
        </div>
      </header>

      {result && (
        <p role="status" className={`border-l-4 px-3 py-2 text-[13px] ${result.success ? "border-[#1b6e35] bg-[#e3f5e8]" : "border-[#b42318] bg-[#fef3f2]"}`}>
          {result.message}
        </p>
      )}

      <div className="grid items-start gap-3 lg:grid-cols-[270px_minmax(0,1fr)]">
        <nav aria-label="Steps and rules" className="border border-[#d8dde3] bg-white py-1">
          <p className="flex items-center gap-2 border-b border-[#d8dde3] px-3 py-2 text-[13px] font-semibold">
            <GitBranch size={15} className="text-[#027acc]" /> Steps and rules
          </p>
          {map.steps.length === 0 && <p className="px-3 py-3 text-xs text-[#5f6b7a]">No steps yet.</p>}
          {map.steps.map((s) => (
            <div key={s.id}>
              <button type="button" className={treeItem(step?.id === s.id && !rule && !addingRule)} onClick={() => setSel({ stepId: s.id })}>
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[#14344f] text-[11px] text-white">{s.stepNumber}</span>
                {s.name}
              </button>
              <div className="ml-5 border-l border-[#d8dde3]">
                {s.rules.map((r) => (
                  <button type="button" key={r.id} className={treeItem(rule?.id === r.id && !addingRule)} onClick={() => setSel({ stepId: s.id, ruleId: r.id })}>
                    {r.name}
                    <span className="ml-auto text-xs font-normal text-[#5f6b7a]">{r.approvers.length} appr.</span>
                  </button>
                ))}
                {canEdit && (
                  <button type="button" className="flex items-center gap-1 px-4 py-1.5 text-xs text-[#027acc] hover:underline" onClick={() => setSel({ stepId: s.id, adding: "rule" })}>
                    <Plus size={12} /> Add rule
                  </button>
                )}
              </div>
            </div>
          ))}
        </nav>

        <section className="min-w-0 border border-[#d8dde3] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d8dde3] bg-[#f3f5f7] px-4 py-2">
            <h2 className="text-sm font-semibold">
              {addingStep ? "New step" : addingRule ? `New rule in ${step?.name}` : rule ? `${step?.name} / ${rule.name}` : `Step ${step?.stepNumber}: ${step?.name}`}
            </h2>
            {canEdit && step && !addingRule && (
              rule ? (
                <DeleteButton key={rule.id} values={{ intent: "rule-delete", stepId: step.id, ruleId: rule.id }} label="Delete rule" confirmText={`Delete rule "${rule.name}"?`} busy={busy} />
              ) : (
                <DeleteButton key={step.id} values={{ intent: "step-delete", stepId: step.id }} label="Delete step" confirmText={`Delete step "${step.name}" and all its rules?`} busy={busy} />
              )
            )}
          </div>

          {rule && !addingRule && (
            <div role="tablist" className="flex border-b border-[#d8dde3] px-2">
              {([
                ["conditions", `Conditions (${rule.conditions.length})`],
                ["approvers", `Approvers (${rule.approvers.length})`],
                ["settings", "Rule settings"],
              ] as const).map(([key, label]) => (
                <button type="button" role="tab" aria-selected={tab === key} key={key} onClick={() => setTab(key)}
                  className={`border-b-[3px] px-4 py-2 text-[13px] ${tab === key ? "border-[#027acc] font-semibold text-[#027acc]" : "border-transparent text-[#5f6b7a]"}`}>
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="p-4">
            {addingStep ? (
              <StepEditor key={`new-${map.steps.length}`} nextNumber={nextNumber} canEdit={canEdit} busy={busy} />
            ) : !step ? (
              <p className="text-[13px] text-[#5f6b7a]">This map has no approval steps.</p>
            ) : addingRule ? (
              <RuleSettings key={`new-${step.id}-${step.rules.length}`} step={step} canEdit={canEdit} busy={busy} />
            ) : !rule ? (
              <StepEditor key={step.id} step={step} nextNumber={nextNumber} canEdit={canEdit} busy={busy} />
            ) : tab === "conditions" ? (
              <Conditions key={rule.id} step={step} rule={rule} canEdit={canEdit} busy={busy} />
            ) : tab === "approvers" ? (
              <Approvers key={rule.id} step={step} rule={rule} users={users} workgroups={workgroups} canEdit={canEdit} busy={busy} />
            ) : (
              <RuleSettings key={rule.id} step={step} rule={rule} canEdit={canEdit} busy={busy} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}