import { useMemo, useState } from "react";
import { isRouteErrorResponse, useLoaderData, useNavigate, useNavigation, useRouteError, useSearchParams } from "react-router";
import { Breadcrumb, Button, Input, Label, MessageStrip, Panel, SearchField, Select } from "~/components/horizon-ui-kit";
import { Modal } from "~/components/horizon-ui-kit/components/Overlay";
import { Icon } from "~/components/horizon-ui-kit/components/Icon";
import { requirePermission } from "../../../.server/session";
import { getApprovalHistory } from "./approval-history.server";
import { HistoryStatusBadge } from "./components/HistoryStatusBadge";
import { ApprovalHistoryDetail } from "./components/ApprovalHistoryDetail";

const VIEW = "workflow.approval_history:view";
export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, VIEW);
  if (!user.companyId) throw new Response("No active company is selected.", { status: 403 });
  const url = new URL(request.url);
  return getApprovalHistory({
    companyId: user.companyId, userId: user.id,
    status: url.searchParams.get("status") ?? "ALL",
    documentType: url.searchParams.get("documentType") ?? "",
    requester: url.searchParams.get("requester") ?? "",
    approver: url.searchParams.get("approver") ?? "",
    search: url.searchParams.get("search") ?? "",
    from: url.searchParams.get("from") ?? "", to: url.searchParams.get("to") ?? "",
    page: Number(url.searchParams.get("page") ?? 1), pageSize: 20,
  });
}
export function meta() { return [{ title: "Approval History | My Work" }]; }

type HistoryItem = Awaited<ReturnType<typeof getApprovalHistory>>["rows"][number];
const fmt = (value: string) => value ? new Date(value).toLocaleDateString() : "-";

export default function ApprovalHistoryRoute() {
  const data = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [params] = useSearchParams();
  const [selected, setSelected] = useState<HistoryItem | null>(null);
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [status, setStatus] = useState(params.get("status") ?? "ALL");
  const [documentType, setDocumentType] = useState(params.get("documentType") ?? "");
  const [requester, setRequester] = useState(params.get("requester") ?? "");
  const [approver, setApprover] = useState(params.get("approver") ?? "");
  const [from, setFrom] = useState(params.get("from") ?? "");
  const [to, setTo] = useState(params.get("to") ?? "");
  const page = data.page;
  const apply = (nextPage = 1) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ status, documentType, requester, approver, search: search.trim(), from, to })) if (value) next.set(key, value);
    next.set("page", String(nextPage));
    navigate(`?${next.toString()}`);
  };
  const reset = () => { setSearch(""); setStatus("ALL"); setDocumentType(""); setRequester(""); setApprover(""); setFrom(""); setTo(""); navigate("."); };
  const summary = data.summary;
  const cards = [
    { label: "Total cycles", value: summary.total, note: "Visible to your account" },
    { label: "Pending", value: summary.pending, note: "In progress" },
    { label: "Approved", value: summary.approved, note: "Completed successfully" },
    { label: "Rejected", value: summary.rejected, note: "Rejected decisions" },
    { label: "Returned", value: summary.returned, note: "Returned for revision" },
    { label: "Cancelled", value: summary.cancelled, note: "Cancelled cycles" },
  ];
  const tabs = ["ALL", "PENDING", "APPROVED", "REJECTED", "RETURNED", "CANCELLED"];
  const range = useMemo(() => data.totalCount ? `${(page - 1) * data.pageSize + 1}–${Math.min(page * data.pageSize, data.totalCount)}` : "0", [data.totalCount, data.pageSize, page]);
  return <div className="hz-root space-y-5">
    <header><Breadcrumb items={[{ label: "Home", to: "/" }, { label: "My Work" }, { label: "Approval History" }]} /><h1 className="mt-2 text-3xl font-bold">Approval History</h1><p className="mt-1 text-[#556b82]">Audit and trace approval cycles, approvers, decisions, and activity within your active company.</p></header>
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{cards.map((card) => <Panel key={card.label}><p className="text-xs font-semibold text-[#556b82]">{card.label}</p><p className="mt-1 text-2xl font-bold text-[#1d2d3e]">{card.value}</p><p className="mt-1 text-xs text-[#556b82]">{card.note}</p></Panel>)}</section>
    <Panel title="Find approval cycles" headerRight={<Button small variant="ghost" onClick={reset}><Icon name="refresh"/> Reset</Button>}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div><Label>Search</Label><SearchField value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Document, requester, approver..." onKeyDown={(e) => { if (e.key === "Enter") apply(); }}/></div>
        <div><Label>Status</Label><Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="ALL">All statuses</option><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option><option value="RETURNED">Returned</option><option value="CANCELLED">Cancelled</option></Select></div>
        <div><Label>Document type</Label><Select value={documentType} onChange={(e) => setDocumentType(e.target.value)}><option value="">All document types</option>{data.documentTypes.map((v) => <option key={v} value={v}>{v.replaceAll("_", " ")}</option>)}</Select></div>
        <div><Label>Requester</Label><Select value={requester} onChange={(e) => setRequester(e.target.value)}><option value="">All requesters</option>{data.requesters.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select></div>
        <div><Label>Approver / Workgroup member</Label><Select value={approver} onChange={(e) => setApprover(e.target.value)}><option value="">All approvers</option>{data.approvers.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select></div>
        <div><Label>Submitted from</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)}/></div>
        <div><Label>Submitted to</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)}/></div>
        <div className="flex items-end"><Button variant="emph" className="w-full" onClick={() => apply()}><Icon name="search"/> Apply filters</Button></div>
      </div>
    </Panel>
    {navigation.state !== "idle" && <MessageStrip tone="info">Loading approval history…</MessageStrip>}
    <Panel title={`Approval cycles (${data.totalCount})`}>
      <div className="mb-3 flex flex-wrap gap-1 border-b border-[#d9e2ec]">{tabs.map((tab) => <button key={tab} type="button" onClick={() => { setStatus(tab); const next = new URLSearchParams(params); next.set("status", tab); next.delete("page"); navigate(`?${next.toString()}`); }} className={`border-b-2 px-3 py-2 text-xs font-semibold ${status === tab ? "border-[#0070f2] text-[#0064d9]" : "border-transparent text-[#556b82]"}`}>{tab === "ALL" ? "All" : tab[0] + tab.slice(1).toLowerCase()}</button>)}</div>
      <div className="overflow-x-auto"><table className="w-full min-w-[850px] border-collapse text-left text-sm"><thead><tr className="border-b border-[#d9dfe3] text-xs text-[#556b82]"><th className="px-3 py-3 font-semibold">Document</th><th className="px-3 py-3 font-semibold">Requester</th><th className="px-3 py-3 font-semibold">Approvers</th><th className="px-3 py-3 font-semibold">Submitted</th><th className="px-3 py-3 font-semibold">Cycle</th><th className="px-3 py-3 font-semibold">Status</th><th className="px-3 py-3 text-right font-semibold">Detail</th></tr></thead>
        <tbody>{data.rows.map((row) => <tr key={row.id} className="border-b border-[#e5e8eb] hover:bg-[#f5faff]"><td className="px-3 py-3"><button type="button" className="text-left font-semibold text-[#0064d9] hover:underline" onClick={() => setSelected(row)}>{row.documentId}</button><p className="mt-1 text-xs text-[#556b82]">{row.documentType.replaceAll("_", " ")}</p></td><td className="px-3 py-3">{row.requester}</td><td className="max-w-[220px] px-3 py-3"><span className="line-clamp-2">{row.approvers.join(", ") || "-"}</span></td><td className="px-3 py-3">{fmt(row.submittedAt)}</td><td className="px-3 py-3">#{row.cycleNumber}</td><td className="px-3 py-3"><HistoryStatusBadge status={row.status}/></td><td className="px-3 py-3 text-right"><Button small variant="neutral" onClick={() => setSelected(row)}>View <Icon name="chev-r"/></Button></td></tr>)}</tbody>
      </table></div>
      {data.rows.length === 0 && <div className="py-10 text-center"><p className="font-semibold">No approval history found</p><p className="mt-1 text-sm text-[#556b82]">Adjust the filters or search terms and try again.</p></div>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e8eb] pt-3 text-sm text-[#556b82]"><span>Showing {range} of {data.totalCount}</span><div className="flex items-center gap-2"><Button small variant="neutral" disabled={page <= 1} onClick={() => apply(page - 1)}>Previous</Button><span>Page {page} / {data.pageCount}</span><Button small variant="neutral" disabled={page >= data.pageCount} onClick={() => apply(page + 1)}>Next</Button></div></div>
    </Panel>
    <Modal open={!!selected} title={selected ? `Approval detail · ${selected.documentId}` : "Approval detail"} size="xl" onClose={() => setSelected(null)} footer={<Button variant="neutral" onClick={() => setSelected(null)}>Close</Button>}>{selected && <ApprovalHistoryDetail row={selected}/>}</Modal>
  </div>;
}

export function ErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? error.status === 403 ? "You do not have permission to view Approval History." : error.statusText : error instanceof Error ? error.message : "An unexpected error occurred.";
  return <div className="hz-root rounded-lg border border-[#f1c5c5] bg-white p-6"><h1 className="text-xl font-bold text-[#aa0808]">Unable to load Approval History</h1><p className="mt-2 text-sm text-[#556b82]">{message}</p></div>;
}
