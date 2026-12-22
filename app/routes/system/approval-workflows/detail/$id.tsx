import { useId, useState, type ReactNode } from "react";
import {
  Form, useLoaderData, useActionData, useNavigate, useNavigation, useSubmit,
} from "react-router";
import { Check, ChevronRight, Send, UserRound, UsersRound } from "lucide-react";
import { Button } from "~/components/horizon-ui-kit/components/Button";
import { Avatar, ListItem, Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Badge, MessageStrip } from "~/components/horizon-ui-kit/components/Feedback";
import { Input, Label, Select } from "~/components/horizon-ui-kit/components/Field";
import { Icon } from "~/components/horizon-ui-kit/components/Icon";
import { Breadcrumb, Tabs } from "~/components/horizon-ui-kit/components/Navigation";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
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
type Pending = { title: string; message: string; values: Record<string, string> };
type EditorProps = { canEdit: boolean; busy: boolean };

const grid = "grid gap-4 md:grid-cols-2";

function Field({ label, required, children }: {
  label: string; required?: boolean; children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id} required={required}>{label}</Label>
      {children(id)}
    </div>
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

function SaveBar({ label, canEdit, busy }: EditorProps & { label: string }) {
  if (!canEdit) return null;
  return (
    <div className="mt-4 flex justify-end">
      <Button type="submit" variant="emph" disabled={busy}>{label}</Button>
    </div>
  );
}

function StepEditor({ step, nextNumber, canEdit, busy }: EditorProps & { step?: Step; nextNumber: number }) {
  return (
    <Form method="post">
      <Hidden values={{ intent: "step-save", stepId: step?.id ?? "" }} />
      <fieldset disabled={!canEdit} className={grid}>
        <Field label="Step number" required>
          {(id) => <Input id={id} name="stepNumber" type="number" min={1} required defaultValue={step?.stepNumber ?? nextNumber} />}
        </Field>
        <Field label="Step name" required>
          {(id) => <Input id={id} name="name" required maxLength={150} placeholder="Department Approval" defaultValue={step?.name} />}
        </Field>
        <Field label="Approval mode">
          {(id) => (
            <Select id={id} name="approvalMode" defaultValue={step?.approvalMode ?? "ANY"}>
              <option value="ANY">Any approver</option>
              <option value="ALL">All approvers</option>
            </Select>
          )}
        </Field>
        <Field label="If no rule matches">
          {(id) => (
            <Select id={id} name="skipIfNoMatchingRule" defaultValue={String(step?.skipIfNoMatchingRule ?? false)}>
              <option value="false">Do not skip</option>
              <option value="true">Skip this step</option>
            </Select>
          )}
        </Field>
        <Field label="Status">
          {(id) => (
            <Select id={id} name="isActive" defaultValue={String(step?.isActive ?? true)}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          )}
        </Field>
        <Field label="Description">
          {(id) => <Input id={id} name="description" defaultValue={step?.description ?? ""} />}
        </Field>
      </fieldset>
      <SaveBar label="Save step" canEdit={canEdit} busy={busy} />
    </Form>
  );
}

function RuleSettings({ step, rule, canEdit, busy }: EditorProps & { step: Step; rule?: Rule }) {
  const nextPriority = Math.max(0, ...step.rules.map((r) => r.priority)) + 1;
  return (
    <Form method="post">
      <Hidden values={{ intent: "rule-save", stepId: step.id, ruleId: rule?.id ?? "" }} />
      <fieldset disabled={!canEdit} className={grid}>
        <Field label="Rule name" required>
          {(id) => <Input id={id} name="name" required maxLength={150} defaultValue={rule?.name} />}
        </Field>
        <Field label="Priority" required>
          {(id) => <Input id={id} name="priority" type="number" min={1} required defaultValue={rule?.priority ?? nextPriority} />}
        </Field>
        <Field label="Rule type">
          {(id) => (
            <Select id={id} name="isDefault" defaultValue={String(rule?.isDefault ?? false)}>
              <option value="false">Conditional</option>
              <option value="true">Default rule</option>
            </Select>
          )}
        </Field>
        <Field label="Status">
          {(id) => (
            <Select id={id} name="isActive" defaultValue={String(rule?.isActive ?? true)}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          )}
        </Field>
      </fieldset>
      <SaveBar label="Save rule" canEdit={canEdit} busy={busy} />
    </Form>
  );
}

const show = (v: unknown) => (v === null || v === undefined ? "" : JSON.stringify(v));

function Conditions({ step, rule, canEdit, busy, onDelete }: EditorProps & {
  step: Step; rule: Rule; onDelete: (p: Pending) => void;
}) {
  const base = { stepId: step.id, ruleId: rule.id };
  const rows: (Rule["conditions"][number] | null)[] = canEdit ? [...rule.conditions, null] : rule.conditions;
  return (
    <div className="space-y-3">
      <MessageStrip tone="info">
        All conditions must be true (AND). Put text in quotes; numbers need none.
      </MessageStrip>
      {rows.map((c) => (
        <Form key={c?.id ?? `new-${rule.conditions.length}`} method="post" className="border-b border-[#e5e8eb] pb-3">
          <Hidden values={{ ...base, intent: "condition-save", conditionId: c?.id ?? "" }} />
          <fieldset disabled={!canEdit} className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Field label="Field" required>
              {(id) => <Input id={id} name="fieldCode" required placeholder="document.amount" defaultValue={c?.fieldCode} />}
            </Field>
            <Field label="Condition">
              {(id) => (
                <Select id={id} name="operator" defaultValue={c?.operator ?? "EQUALS"}>
                  {OPERATORS.map((o) => <option key={o} value={o}>{o.replaceAll("_", " ")}</option>)}
                </Select>
              )}
            </Field>
            <Field label="Value">
              {(id) => <Input id={id} name="value" placeholder='5000000 or "IT"' defaultValue={show(c?.value)} />}
            </Field>
            <Field label="Value 2">
              {(id) => <Input id={id} name="valueTo" placeholder="BETWEEN only" defaultValue={show(c?.valueTo)} />}
            </Field>
          </fieldset>
          {canEdit && (
            <div className="mt-2 flex justify-end gap-2">
              {c && (
                <Button
                  type="button" small variant="reject" disabled={busy}
                  onClick={() => onDelete({ title: "Delete condition", message: `Delete the condition on ${c.fieldCode}?`, values: { ...base, intent: "condition-delete", conditionId: c.id } })}
                >
                  <Icon name="delete" /> Delete
                </Button>
              )}
              <Button type="submit" small variant={c ? undefined : "emph"} disabled={busy}>
                <Icon name={c ? "edit" : "add"} /> {c ? "Update" : "Add condition"}
              </Button>
            </div>
          )}
        </Form>
      ))}
    </div>
  );
}

function Approvers({ step, rule, users, workgroups, canEdit, busy, onDelete }: EditorProps & {
  step: Step; rule: Rule; users: Option[]; workgroups: Option[]; onDelete: (p: Pending) => void;
}) {
  const [type, setType] = useState("USER");
  const base = { stepId: step.id, ruleId: rule.id };
  const isUser = type === "USER";
  return (
    <div>
      {rule.approvers.length === 0 && (
        <MessageStrip tone="warn">No approvers yet. Add a user or a workgroup.</MessageStrip>
      )}
      {rule.approvers.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-3 border-b border-[#e5e8eb] py-2">
          {a.approverType === "USER" ? <UserRound size={18} /> : <UsersRound size={18} />}
          <span className="min-w-0 flex-1 font-semibold">{a.label}</span>
          <Badge tone="info">
            {a.approverType === "USER" ? "User" : a.workgroupMode === "ALL_MEMBERS" ? "All members" : "Any member"}
          </Badge>
          {canEdit && (
            <Button
              type="button" small variant="reject" disabled={busy}
              onClick={() => onDelete({ title: "Remove approver", message: `Remove ${a.label}?`, values: { ...base, intent: "approver-delete", approverId: a.id } })}
            >
              <Icon name="delete" /> Remove
            </Button>
          )}
        </div>
      ))}
      {canEdit && (
        <Form method="post" key={rule.approvers.length} className="mt-4">
          <Hidden values={{ ...base, intent: "approver-add" }} />
          {isUser && <Hidden values={{ workgroupMode: "ANY_MEMBER" }} />}
          <div className={grid}>
            <Field label="Approver type" required>
              {(id) => (
                <Select id={id} name="approverType" value={type} onChange={(e: { target: { value: string } }) => setType(e.target.value)}>
                  <option value="USER">User</option>
                  <option value="WORKGROUP">Workgroup</option>
                </Select>
              )}
            </Field>
            <Field key={type} label={isUser ? "User" : "Workgroup"} required>
              {(id) => (
                <Select id={id} name={isUser ? "userId" : "workgroupId"} required>
                  <option value="">Select…</option>
                  {(isUser ? users : workgroups).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </Select>
              )}
            </Field>
            {!isUser && (
              <Field label="Who approves">
                {(id) => (
                  <Select id={id} name="workgroupMode">
                    <option value="ANY_MEMBER">Any member</option>
                    <option value="ALL_MEMBERS">All members</option>
                  </Select>
                )}
              </Field>
            )}
          </div>
          <SaveBar label="Add approver" canEdit={canEdit} busy={busy} />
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
  const navigate = useNavigate();
  const submit = useSubmit();
  const { can } = useCan();
  const canEdit = can("system.approval_workflows:update");
  const [sel, setSel] = useState<Selection>({});
  const [tab, setTab] = useState("conditions");
  const [pending, setPending] = useState<Pending | null>(null);
  const [dismissed, setDismissed] = useState<unknown>(null);

  const addingStep = canEdit && (sel.adding === "step" || map.steps.length === 0);
  const step = addingStep ? undefined : (map.steps.find((s) => s.id === sel.stepId) ?? map.steps[0]);
  const rule = step?.rules.find((r) => r.id === sel.ruleId);
  const addingRule = canEdit && sel.adding === "rule" && !!step;
  const nextNumber = Math.max(0, ...map.steps.map((s) => s.stepNumber)) + 1;

  const title = addingStep
    ? "New step"
    : addingRule
      ? `New rule in ${step?.name}`
      : rule
        ? `${step?.name} / ${rule.name}`
        : step
          ? `Step ${step.stepNumber}: ${step.name}`
          : "Approval steps";

  const summary = [
    ["Map code", map.code],
    ["Document type", map.documentType.replaceAll("_", " ")],
    ["Return target", map.returnTarget.replaceAll("_", " ")],
    ["Version", String(map.version)],
    ["Description", map.description || "-"],
  ];

  return (
    <div className="hz-root space-y-4">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "System" },
            { label: "Approval Workflows", to: "/system/approval-workflows" },
            { label: map.code },
          ]}
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="m-0 text-3xl font-bold">{map.name}</h1>
          <Badge tone={map.isActive ? "ok" : "none"}>{map.isActive ? "Active" : "Inactive"}</Badge>
          {canEdit && (
            <div className="ml-auto flex gap-2">
              <Button type="button" onClick={() => navigate(`/system/approval-workflows/edit/${map.id}`)}>
                <Icon name="edit" /> Edit map
              </Button>
              <Button type="button" variant="emph" onClick={() => setSel({ adding: "step" })}>
                <Icon name="add" /> Add step
              </Button>
            </div>
          )}
        </div>
      </div>

      {result && dismissed !== result && (
        <MessageStrip tone={result.success ? "ok" : "err"} onClose={() => setDismissed(result)}>
          {result.message}
        </MessageStrip>
      )}

      <Panel title="General information">
        <dl className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {summary.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-[#556b82]">{label}</dt>
              <dd className="font-semibold text-[#1d2d3e]">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex items-center gap-2 overflow-x-auto border-t border-[#e5e8eb] pt-4">
          <span className="flex shrink-0 items-center gap-1"><Send size={15} /> Submitted</span>
          {map.steps.filter((s) => s.isActive).map((s) => (
            <div key={s.id} className="flex shrink-0 items-center gap-2">
              <ChevronRight size={16} />
              <Button type="button" small variant={step?.id === s.id ? "emph" : undefined} onClick={() => setSel({ stepId: s.id })}>
                {s.stepNumber}. {s.name}
              </Button>
            </div>
          ))}
          <ChevronRight size={16} className="shrink-0" />
          <span className="flex shrink-0 items-center gap-1 text-green-700"><Check size={15} /> Approved</span>
        </div>
      </Panel>

      <div className="grid items-start gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
        <Panel title="Steps and rules">
          <div className="-m-4">
            {map.steps.length === 0 && <p className="p-4 text-sm text-[#556b82]">No steps yet.</p>}
            {map.steps.map((s) => (
              <div key={s.id}>
                <ListItem selected={step?.id === s.id && !rule && !addingRule} onClick={() => setSel({ stepId: s.id })}>
                  <Avatar initials={String(s.stepNumber)} title={s.name} />
                  <span className="font-semibold">{s.name}</span>
                </ListItem>
                <div className="pl-8">
                  {s.rules.map((r) => (
                    <ListItem key={r.id} selected={rule?.id === r.id && !addingRule} onClick={() => setSel({ stepId: s.id, ruleId: r.id })}>
                      <span className="flex-1">{r.name}</span>
                      <Badge tone={r.approvers.length ? "info" : "warn"}>{r.approvers.length}</Badge>
                    </ListItem>
                  ))}
                  {canEdit && (
                    <div className="py-2">
                      <Button type="button" small variant="ghost" onClick={() => setSel({ stepId: s.id, adding: "rule" })}>
                        <Icon name="add" /> Add rule
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <div className="min-w-0">
          <Panel title={title}>
            {canEdit && step && !addingRule && (
              <div className="mb-3 flex justify-end">
                <Button
                  type="button" small variant="reject" disabled={busy}
                  onClick={() => setPending(
                    rule
                      ? { title: "Delete rule", message: `Delete rule "${rule.name}"?`, values: { intent: "rule-delete", stepId: step.id, ruleId: rule.id } }
                      : { title: "Delete step", message: `Delete step "${step.name}" and all its rules?`, values: { intent: "step-delete", stepId: step.id } },
                  )}
                >
                  <Icon name="delete" /> {rule ? "Delete rule" : "Delete step"}
                </Button>
              </div>
            )}

            {rule && !addingRule && (
              <div className="mb-4">
                <Tabs
                  tabs={[
                    { id: "conditions", label: `Conditions (${rule.conditions.length})` },
                    { id: "approvers", label: `Approvers (${rule.approvers.length})` },
                    { id: "settings", label: "Rule settings" },
                  ]}
                  activeId={tab}
                  onChange={setTab}
                />
              </div>
            )}

            {addingStep ? (
              <StepEditor key={`new-${map.steps.length}`} nextNumber={nextNumber} canEdit={canEdit} busy={busy} />
            ) : !step ? (
              <p className="text-sm text-[#556b82]">This map has no approval steps.</p>
            ) : addingRule ? (
              <RuleSettings key={`new-${step.id}-${step.rules.length}`} step={step} canEdit={canEdit} busy={busy} />
            ) : !rule ? (
              <StepEditor key={step.id} step={step} nextNumber={nextNumber} canEdit={canEdit} busy={busy} />
            ) : tab === "conditions" ? (
              <Conditions key={rule.id} step={step} rule={rule} canEdit={canEdit} busy={busy} onDelete={setPending} />
            ) : tab === "approvers" ? (
              <Approvers key={rule.id} step={step} rule={rule} users={users} workgroups={workgroups} canEdit={canEdit} busy={busy} onDelete={setPending} />
            ) : (
              <RuleSettings key={rule.id} step={step} rule={rule} canEdit={canEdit} busy={busy} />
            )}
          </Panel>
        </div>
      </div>

      <Dialog
        open={pending !== null}
        title={pending?.title ?? ""}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) submit(pending.values, { method: "post" });
          setPending(null);
        }}
      >
        {pending?.message}
      </Dialog>
    </div>
  );
}