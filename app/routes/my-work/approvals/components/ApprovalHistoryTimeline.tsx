import type { ApprovalRow } from "../types/approval.types";
export function ApprovalHistoryTimeline({ history, decisions }: Pick<ApprovalRow, "history" | "decisions">) {
  const events = [
    ...history.map((h) => ({ date: h.createdAt, title: h.action.replaceAll("_", " "), detail: `${h.actor}${h.description ? ` — ${h.description}` : ""}` })),
    ...decisions.map((d) => ({ date: d.decidedAt, title: d.decision, detail: `${d.actor}${d.comments ? ` — ${d.comments}` : ""}` })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  return <ol className="space-y-3">{events.map((e, i) => <li key={`${e.date}-${i}`} className="border-l-2 border-[#d9e2ec] pl-3"><p className="text-sm font-semibold text-[#1d2d3e]">{e.title}</p><p className="text-xs text-[#667085]">{new Date(e.date).toLocaleString()}</p><p className="text-sm text-[#556b82]">{e.detail}</p></li>)}</ol>;
}
