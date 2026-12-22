import { useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { requirePermission } from "~/.server/session";
import {
  cancelPurchaseRequisition,
  getPurchaseRequisition,
  submitPurchaseRequisition,
  syncPurchaseRequisitionApprovalOutcome,
} from "./purchase-requisition.server";
import {
  compact,
  Field,
  money,
  PrGrid,
  PrScreen,
  StatusBadge,
} from "../purchase-requests/components/PrUi";
import type { ColDef } from "ag-grid-community";

const base = "procurement.purchase_requisitions";

export async function loader({ request, params }: { request: Request; params: { id?: string } }) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId || !params.id) throw new Response("Invalid request.", { status: 400 });
  await syncPurchaseRequisitionApprovalOutcome(user.companyId, params.id);
  const record = await getPurchaseRequisition(user.companyId, params.id);
  if (!record) throw new Response("Purchase Requisition tidak ditemukan.", { status: 404 });
  return { record, permissions: user.permissions };
}

export async function action({ request, params }: { request: Request; params: { id?: string } }) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (!params.id) throw new Response("Invalid request.", { status: 400 });
  const permission = intent === "submit" ? `${base}:submit` : `${base}:cancel`;
  const user = await requirePermission(request, permission);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  try {
    if (intent === "submit") {
      const result = await submitPurchaseRequisition(user.companyId, user.id, params.id);
      return { success: true, message: result.message };
    }
    if (intent === "cancel") {
      await cancelPurchaseRequisition(user.companyId, user.id, params.id, String(form.get("reason") ?? ""));
      return { success: true, message: "Purchase Requisition dibatalkan dan alokasi sumber dikembalikan." };
    }
    return { success: false, message: "Action tidak dikenal." };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Operasi gagal." };
  }
}

type Line = NonNullable<Awaited<ReturnType<typeof getPurchaseRequisition>>>["lines"][number];

export default function PurchaseRequisitionDetailRoute() {
  const { record, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const [reason, setReason] = useState("");
  const busy = fetcher.state !== "idle";
  const can = (action: string) => permissions.includes(`${base}:${action}`);
  const open = ["DRAFT", "REJECTED"].includes(record.status);
  const ro = (label: string, value: string | null | undefined) => (
    <Field label={label}>
      <Input className={compact} readOnly value={value || "—"} />
    </Field>
  );
  const lineCols: ColDef<Line>[] = [
    { field: "lineNumber", headerName: "#", width: 60, minWidth: 60 },
    { field: "inventoryItem", headerName: "Inventory Item", width: 200 },
    { field: "description", headerName: "Description", flex: 1, minWidth: 220 },
    { field: "branch", headerName: "Branch", width: 150 },
    { field: "warehouse", headerName: "Warehouse", width: 160 },
    { field: "uom", headerName: "UOM", width: 100 },
    { field: "quantity", headerName: "Requisition Qty.", width: 125, type: "rightAligned" },
    { field: "requiredDate", headerName: "Required Date", width: 140 },
    { field: "estimatedUnitCost", headerName: "Est. Unit Cost", width: 145, type: "rightAligned", valueFormatter: (p) => money(p.value) },
    { field: "estimatedAmount", headerName: "Est. Ext. Cost", width: 150, type: "rightAligned", valueFormatter: (p) => money(p.value) },
    { field: "status", headerName: "Status", width: 140, cellRenderer: (p: { value?: string }) => p.value ? <StatusBadge status={p.value} /> : "—" },
  ];

  return (
    <div className="hz-root space-y-4">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Procurement" },
          { label: "Purchase Requisitions", to: "/procurement/purchase-requisitions" },
          { label: record.requisitionNumber },
        ]}
      />
      {fetcher.data?.message && (
        <p className="rounded border bg-white p-2 text-sm">{fetcher.data.message}</p>
      )}
      <PrScreen
        title={record.requisitionNumber}
        status={record.status}
        toolbar={
          <>
            <Button small onClick={() => navigate("/procurement/purchase-requisitions")}>Back</Button>
            {can("update") && open && (
              <Button small onClick={() => navigate(`/procurement/purchase-requisitions/${record.id}/edit`)}>Edit</Button>
            )}
            {can("submit") && open && (
              <Button small variant="emph" disabled={busy}
                onClick={() => fetcher.submit({ intent: "submit" }, { method: "post" })}>
                Submit for Approval
              </Button>
            )}
            {can("cancel") && open && (
              <Button small variant="reject" disabled={busy || !reason.trim()}
                onClick={() => fetcher.submit({ intent: "cancel", reason }, { method: "post" })}>
                Cancel Requisition
              </Button>
            )}
          </>
        }
        columns={[
          <>
            {ro("Ref. Nbr.", record.requisitionNumber)}
            {ro("Requisition Date", record.requisitionDate)}
            {ro("Required Date", record.requiredDate)}
            {ro("Submitted At", record.submittedAt ? new Date(record.submittedAt).toLocaleString("id-ID") : null)}
          </>,
          <>
            {ro("Currency", record.currencyCode)}
            {ro("Sourcing Method", record.sourcingMethod)}
            {ro("Cost Center", record.costCenter)}
            {ro("Description", record.description)}
            {ro("Approved By", record.approvedBy)}
          </>,
          <>
            {ro("Estimated Total Cost", `${record.currencyCode} ${money(record.estimatedTotalCost)}`)}
            {ro("Total Lines", String(record.lines.length))}
            <Field label="Status"><span><StatusBadge status={record.status} /></span></Field>
            {ro("Approved At", record.approvedAt ? new Date(record.approvedAt).toLocaleDateString("id-ID") : null)}
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<Line>
              title={`Requisition Lines (${record.lines.length})`}
              rowData={record.lines}
              columnDefs={lineCols}
              getRowId={(p) => p.data.id}
            />
          ),
          allocations: (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#1d2d3e]">Source Purchase Requests</h3>
              {record.lines.map((line) => (
                <div key={line.id} className="border-b border-[#e5e5e5] pb-3 last:border-0">
                  <p className="text-sm font-semibold">Line {line.lineNumber} · {line.inventoryItem}</p>
                  {line.sources.length ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {line.sources.map((source) => (
                        <span key={source.id} className={`rounded border px-2 py-1 text-xs ${source.cancelled ? "border-red-200 text-red-700 line-through" : "border-[#d5dce3] text-[#33465a]"}`}>
                          {source.requestNumber} / Line {source.lineNumber}: {source.quantity} {source.cancelled ? "(cancelled)" : ""}
                        </span>
                      ))}
                    </div>
                  ) : <p className="text-sm text-[#718096]">No source request link.</p>}
                </div>
              ))}
            </div>
          ),
          shipping: (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#1d2d3e]">RFQ & Purchase Order Progress</h3>
              {record.lines.map((line) => (
                <div key={line.id} className="grid gap-2 border-b border-[#e5e5e5] pb-3 text-sm md:grid-cols-4">
                  <span className="font-medium">Line {line.lineNumber}</span>
                  <span>RFQ Qty: {line.rfqQuantity}</span>
                  <span>PO Qty: {line.poQuantity}</span>
                  <span>PO Lines: {line.poCount}</span>
                  <div className="md:col-span-4 flex flex-wrap gap-2">
                    {line.rfqs.map((rfq, i) => <span key={`${rfq.rfqNumber}-${i}`} className="rounded bg-[#eef6fc] px-2 py-1 text-xs">{rfq.rfqNumber}: {rfq.quantity}</span>)}
                  </div>
                </div>
              ))}
              <p className="text-xs text-[#718096]">RFQ dan PO dibuat melalui proses sourcing masing-masing; halaman ini menampilkan referensi yang sudah terbentuk.</p>
            </div>
          ),
          approvals: (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#1d2d3e]">Approval History</h3>
              {record.approvalCycles.length ? record.approvalCycles.map((cycle) => (
                <div key={cycle.cycleNumber} className="flex flex-wrap items-center justify-between border-b border-[#e5e5e5] py-2 text-sm">
                  <span>Cycle {cycle.cycleNumber}</span>
                  <StatusBadge status={cycle.status} />
                  <span className="text-xs text-[#718096]">{new Date(cycle.submittedAt).toLocaleString("id-ID")}</span>
                  <span className="text-xs text-[#718096]">{cycle.completedAt ? new Date(cycle.completedAt).toLocaleString("id-ID") : "In progress"}</span>
                </div>
              )) : <p className="text-sm text-[#718096]">Belum ada approval cycle.</p>}
            </div>
          ),
          other: (
            <div className="max-w-xl space-y-3">
              <h3 className="text-sm font-semibold text-[#1d2d3e]">Other Information</h3>
              {can("cancel") && open ? (
                <Field label="Cancellation reason *">
                  <Input className={compact} value={reason} onChange={(e: { target: { value: string } }) => setReason(e.target.value)} placeholder="Reason for cancellation" />
                </Field>
              ) : <p className="text-sm text-[#718096]">Tidak ada informasi tambahan.</p>}
            </div>
          ),
        }}
      />
    </div>
  );
}
