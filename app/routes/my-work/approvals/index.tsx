import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate, useSearchParams, useNavigation, isRouteErrorResponse, useRouteError } from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { Dialog, ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { requirePermission } from "../../../.server/session";
import { approvalDecisionSchema } from "./approval.schema";
import { getMyApprovalInbox, processMyApproval } from "./approval.server";
import { ApprovalGrid } from "./components/ApprovalGrid";
import { ApprovalFilter } from "./components/ApprovalFilter";
import { ApprovalDetail } from "./components/ApprovalDetail";
import { ApprovalActionDialog } from "./components/ApprovalActionDialog";
import type { ApprovalDecision, ApprovalRow } from "./types/approval.types";

const VIEW = "workflow.my_approvals:view";
const DECISION_PERMISSION: Record<ApprovalDecision, string> = {
  APPROVE: "workflow.my_approvals:approve",
  REJECT: "workflow.my_approvals:reject",
  RETURN: "workflow.my_approvals:return",
};

export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, VIEW);
  if (!user.companyId) throw new Response("No active company is selected.", { status: 403 });
  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? "PENDING";
  const inbox = await getMyApprovalInbox({
    companyId: user.companyId, userId: user.id, status,
    search: url.searchParams.get("search") ?? "",
    documentType: url.searchParams.get("documentType") ?? "",
    requester: url.searchParams.get("requester") ?? "",
    from: url.searchParams.get("from") ?? "", to: url.searchParams.get("to") ?? "",
    page: Number(url.searchParams.get("page") ?? 1), pageSize: 20,
  });
  return { ...inbox, permissions: { approve: user.permissions.includes(DECISION_PERMISSION.APPROVE), reject: user.permissions.includes(DECISION_PERMISSION.REJECT), return: user.permissions.includes(DECISION_PERMISSION.RETURN) } };
}

export async function action({ request }: { request: Request }) {
  const form = await request.formData();
  const parsed = approvalDecisionSchema.safeParse({
    taskId: String(form.get("taskId") ?? ""),
    decision: String(form.get("decision") ?? ""),
    comments: String(form.get("comments") ?? ""),
  });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid approval request." };
  const permission = DECISION_PERMISSION[parsed.data.decision];
  const user = await requirePermission(request, permission);
  if (!user.companyId) return { success: false, message: "No active company is selected." };
  const result = await processMyApproval({
    companyId: user.companyId, userId: user.id, taskId: parsed.data.taskId,
    decision: parsed.data.decision, comments: parsed.data.comments,
  });
  return result.success
    ? { success: true, message: parsed.data.decision === "APPROVE" ? "Approval completed." : parsed.data.decision === "REJECT" ? "Approval rejected." : "Document returned for revision." }
    : { success: false, message: result.message };
}

export function meta() { return [{ title: "My Approvals | My Work" }]; }

type Toast = { id: number; text: string };
export default function MyApprovalsRoute() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [params] = useSearchParams();
  const [detail, setDetail] = useState<ApprovalRow | null>(null);
  const [actionRow, setActionRow] = useState<ApprovalRow | null>(null);
  const [decision, setDecision] = useState<ApprovalDecision | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const lastData = useRef<typeof fetcher.data>(undefined);
  const busy = fetcher.state !== "idle";
  const activeStatus = params.get("status") ?? "PENDING";

  useEffect(() => {
    if (!fetcher.data || fetcher.data === lastData.current) return;
    lastData.current = fetcher.data;
    const item = { id: Date.now(), text: fetcher.data.message };
    setToasts((old) => [...old, item]);
    const timer = setTimeout(() => setToasts((old) => old.filter((x) => x.id !== item.id)), fetcher.data.success ? 2600 : 5000);
    if (fetcher.data.success) { setActionRow(null); setDecision(null); navigate(".", { replace: true }); }
    return () => clearTimeout(timer);
  }, [fetcher.data, navigate]);

  const setPage = (page: number) => { const next = new URLSearchParams(params); next.set("page", String(page)); navigate(`?${next.toString()}`); };
  const setTab = (status: string) => {
    const next = new URLSearchParams(params);
    next.set("status", status); next.delete("page");
    navigate(`?${next.toString()}`);
  };
  const applyFilter = (form: FormData) => {
    const next = new URLSearchParams(params);
    for (const key of ["search", "documentType", "requester", "from", "to"]) {
      const value = String(form.get(key) ?? "");
      if (value) next.set(key, value); else next.delete(key);
    }
    next.delete("page"); navigate(`?${next.toString()}`);
  };
  const submitDecision = (comments: string) => {
    if (!actionRow || !decision || busy) return;
    const form = new FormData(); form.set("taskId", actionRow.id); form.set("decision", decision); form.set("comments", comments);
    fetcher.submit(form, { method: "post" });
  };
  const tabs = ["PENDING", "APPROVED", "REJECTED", "RETURNED", "ALL"];
  const summary = data.summary;
  const currentPage = data.page;
  const pageCount = Math.max(1, Math.ceil(data.totalCount / data.pageSize));

  return <div className="hz-root space-y-5">
    <div><Breadcrumb items={[{ label: "Home", to: "/" }, { label: "My Work" }, { label: "My Approvals" }]} /><h1 className="mt-2 text-3xl font-bold">My Approvals</h1><p className="mt-1 text-[#556b82]">Review and process documents assigned to you for approval.</p></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {[{ label: "Pending Approval", value: summary.pending }, { label: "Approved", value: summary.approved }, { label: "Rejected", value: summary.rejected }, { label: "Returned", value: summary.returned }].map((x) => <div key={x.label} className="rounded-lg border border-[#e5e8eb] bg-white p-4"><p className="text-xs font-semibold text-[#667085]">{x.label}</p><p className="mt-1 text-2xl font-bold text-[#1d2d3e]">{x.value}</p></div>)}
    </div>
    <div className="flex flex-wrap gap-1 border-b border-[#d9e2ec]">{tabs.map((tab) => <button key={tab} onClick={() => setTab(tab)} className={`border-b-2 px-4 py-2 text-sm font-semibold ${activeStatus === tab ? "border-[#0a6ed1] text-[#0a6ed1]" : "border-transparent text-[#667085]"}`}>{tab === "ALL" ? "All" : tab[0] + tab.slice(1).toLowerCase()}</button>)}</div>
    <ApprovalFilter search={params.get("search") ?? ""} documentType={params.get("documentType") ?? ""} requester={params.get("requester") ?? ""} from={params.get("from") ?? ""} to={params.get("to") ?? ""} documentTypes={data.documentTypes} requesters={data.requesters} onChange={applyFilter}/>
    {(busy || navigation.state !== "idle") && <p className="text-sm text-[#667085]">{busy ? "Processing approval…" : "Loading approvals…"}</p>}
    <ApprovalGrid rows={data.rows} permissions={data.permissions} onDetail={setDetail} onDecision={(row, next) => { setActionRow(row); setDecision(next); }}/>
    {data.totalCount > 0 && <div className="flex items-center justify-between text-sm text-[#667085]"><span>Showing {(currentPage - 1) * data.pageSize + 1}–{Math.min(currentPage * data.pageSize, data.totalCount)} of {data.totalCount}</span><div className="flex gap-2"><button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><span className="px-2 py-1">Page {currentPage} / {pageCount}</span><button disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></div>}
    <Dialog open={!!detail} title="Approval Details" onClose={() => setDetail(null)} onConfirm={() => setDetail(null)}>{detail && <ApprovalDetail row={detail}/>}</Dialog>
    <ApprovalActionDialog row={actionRow} decision={decision} busy={busy} onClose={() => { setActionRow(null); setDecision(null); }} onConfirm={submitDecision}/>
    <ToastContainer messages={toasts}/>
  </div>;
}

export function ErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? error.status === 403 ? "You do not have permission to view My Approvals." : error.status === 404 ? "Approval resource was not found." : error.statusText : error instanceof Error ? error.message : "An unexpected error occurred.";
  return <div className="hz-root rounded-lg border border-[#f1c5c5] bg-white p-6"><h1 className="text-xl font-bold text-[#aa0808]">Unable to load My Approvals</h1><p className="mt-2 text-sm text-[#556b82]">{message}</p></div>;
}
