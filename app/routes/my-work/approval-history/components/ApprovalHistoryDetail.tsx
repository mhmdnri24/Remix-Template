import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Badge } from "~/components/horizon-ui-kit/components/Feedback";
import { HistoryStatusBadge } from "./HistoryStatusBadge";

type HistoryRow = Record<string, any>;
const fmt = (value: string) => value ? new Date(value).toLocaleString() : "-";

export function ApprovalHistoryDetail({ row }: { row: HistoryRow }) {
  const steps = Array.isArray(row.snapshot?.steps) ? row.snapshot.steps as HistoryRow[] : [];
  return <div className="space-y-4">
    <Panel title="Document & Requester">
      <dl className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        <div><dt className="text-xs text-[#556b82]">Document type</dt><dd className="mt-1 font-semibold">{row.documentType}</dd></div>
        <div><dt className="text-xs text-[#556b82]">Document ID</dt><dd className="mt-1 break-all font-semibold">{row.documentId}</dd></div>
        <div><dt className="text-xs text-[#556b82]">Requester</dt><dd className="mt-1">{row.requester}</dd></div>
        <div><dt className="text-xs text-[#556b82]">Submitted</dt><dd className="mt-1">{fmt(row.submittedAt)}</dd></div>
        <div><dt className="text-xs text-[#556b82]">Cycle</dt><dd className="mt-1">#{row.cycleNumber}</dd></div>
        <div><dt className="text-xs text-[#556b82]">Status</dt><dd className="mt-1"><HistoryStatusBadge status={row.status}/></dd></div>
      </dl>
      {row.documentLabel && <p className="mt-3 text-sm text-[#556b82]">{row.documentLabel}</p>}
    </Panel>
    <Panel title="Approval steps">
      <div className="space-y-4">
        {steps.map((step, index) => {
          const matching = row.tasks.filter((task: HistoryRow) => task.stepNumber === Number(step.stepNumber));
          return <div key={String(step.id ?? index)} className="rounded-lg border border-[#e5e8eb] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-semibold">Step {step.stepNumber}: {step.name}</div><Badge tone={step.skipped ? "none" : "info"}>{step.skipped ? "Skipped" : String(step.approvalMode ?? "ANY")}</Badge></div>
            {step.description && <p className="mt-1 text-sm text-[#556b82]">{step.description}</p>}
            <div className="mt-3 space-y-2">
              {matching.length ? matching.map((task: HistoryRow) => <div key={task.id} className="rounded bg-[#f5f6f7] p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{task.assignedUser?.name ?? task.workgroup?.name ?? "Approver"}</span><HistoryStatusBadge status={task.status}/></div>
                {task.workgroup && <p className="mt-1 text-xs text-[#556b82]">Workgroup: {task.workgroup.name}{task.workgroup.code ? ` (${task.workgroup.code})` : ""} · {task.workgroupMode ?? ""}</p>}
                {task.members?.length > 0 && <p className="mt-1 text-xs text-[#556b82]">Members: {task.members.map((m: HistoryRow) => m.name).join(", ")}</p>}
                {task.decisions.length > 0 && <div className="mt-2 space-y-2 border-t border-[#d9dfe3] pt-2">{task.decisions.map((decision: HistoryRow) => <div key={decision.id}><p className="font-medium">{decision.actor} · {decision.decision} · {fmt(decision.decidedAt)}</p>{decision.comments && <p className="mt-1 whitespace-pre-wrap text-[#556b82]">Komentar/alasan: {decision.comments}</p>}</div>)}</div>}
              </div>) : <p className="text-sm text-[#556b82]">No task recorded for this step.</p>}
            </div>
          </div>;
        })}
      </div>
    </Panel>
    <Panel title={`All decisions (${row.decisions.length})`}>
      {row.decisions.length ? <div className="space-y-3">{row.decisions.map((d: HistoryRow) => <div key={d.id} className="border-b border-[#e5e8eb] pb-3 last:border-0 last:pb-0"><div className="flex flex-wrap items-center justify-between gap-2"><b>{d.actor}</b><Badge tone={d.decision === "APPROVE" ? "ok" : d.decision === "REJECT" ? "err" : "warn"}>{d.decision}</Badge></div><p className="mt-1 text-xs text-[#556b82]">Step {d.stepNumber} · {d.stepName} · {fmt(d.decidedAt)}</p>{d.comments && <p className="mt-2 whitespace-pre-wrap text-sm">{d.comments}</p>}</div>)}</div> : <p className="text-sm text-[#556b82]">Belum ada keputusan.</p>}
    </Panel>
    <Panel title={`Activity timeline (${row.history.length})`}>
      {row.history.length ? <ol className="space-y-0">{row.history.map((event: HistoryRow, index: number) => <li key={event.id} className="relative border-l-2 border-[#d9e2ec] pb-5 pl-4 last:border-transparent last:pb-0"><span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-[#0070f2]"/><p className="font-semibold">{event.action.replaceAll("_", " ")}</p><p className="text-xs text-[#556b82]">{fmt(event.createdAt)} · {event.actor}</p>{event.description && <p className="mt-1 whitespace-pre-wrap text-sm">{event.description}</p>}{event.details && <details className="mt-2 text-xs text-[#556b82]"><summary className="cursor-pointer">Detail aktivitas</summary><pre className="mt-2 overflow-auto rounded bg-[#f5f6f7] p-2">{JSON.stringify(event.details, null, 2)}</pre></details>}</li>)}</ol> : <p className="text-sm text-[#556b82]">Belum ada aktivitas.</p>}
    </Panel>
  </div>;
}
