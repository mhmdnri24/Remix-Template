import { Link, useFetcher, useLoaderData, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { compact, Field, money, PrGrid, PrScreen, StatusBadge } from "~/components/PrUi";
import { requirePermission } from "~/.server/session";
import {
  cancelPurchaseReceipt,
  confirmPurchaseReceipt,
  deletePurchaseReceiptDraft,
  loadPurchaseReceipt,
  postPurchaseReceipt,
  submitPurchaseReceipt,
  syncPurchaseReceiptApprovalOutcome,
} from "./purchase-receipt.server";

const base = "procurement.purchase_receipts";

const tabs = [
  { id: "details", label: "Details" },
  { id: "orders", label: "Orders" },
  { id: "apBills", label: "AP Bills" },
  { id: "approvals", label: "Approvals" },
  { id: "audit", label: "Audit Information" },
];

export async function loader({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId || !params.id) throw new Response("Invalid request.", { status: 400 });
  await syncPurchaseReceiptApprovalOutcome(user.companyId, params.id);
  const record = await loadPurchaseReceipt(user.companyId, params.id);
  if (!record) throw new Response("Purchase Receipt tidak ditemukan.", { status: 404 });
  return { record, permissions: user.permissions };
}

export async function action({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (!params.id) throw new Response("Invalid request.", { status: 400 });

  const permMap: Record<string, string> = {
    submit: `${base}:submit`,
    confirm: `${base}:confirm`,
    post: `${base}:post`,
    cancel: `${base}:cancel`,
    delete: `${base}:delete`,
  };
  const permission = permMap[intent];
  if (!permission) return { success: false, message: "Action tidak dikenal." };

  const user = await requirePermission(request, permission);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  try {
    if (intent === "submit") {
      const res = await submitPurchaseReceipt(user.companyId, user.id, params.id);
      return { success: true, message: res.message };
    }
    if (intent === "confirm") {
      await confirmPurchaseReceipt(user.companyId, params.id);
      return { success: true, message: "Purchase Receipt dikonfirmasi." };
    }
    if (intent === "post") {
      await postPurchaseReceipt(user.companyId, user.id, params.id);
      return { success: true, message: "Purchase Receipt berhasil di-post ke inventory." };
    }
    if (intent === "cancel") {
      await cancelPurchaseReceipt(user.companyId, params.id);
      return { success: true, message: "Purchase Receipt dibatalkan." };
    }
    if (intent === "delete") {
      await deletePurchaseReceiptDraft(user.companyId, params.id);
      return { success: true, message: "Draft Purchase Receipt dihapus." };
    }
    return { success: false, message: "Action tidak dikenal." };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Operasi gagal.",
    };
  }
}

type Line = NonNullable<Awaited<ReturnType<typeof loadPurchaseReceipt>>>["lines"][number];
type PoLine = NonNullable<Awaited<ReturnType<typeof loadPurchaseReceipt>>>["poLines"][number];

const fmtDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("id-ID") : "—";

export default function PurchaseReceiptDetailRoute() {
  const { record, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const busy = fetcher.state !== "idle";
  const can = (actionName: string) => permissions.includes(`${base}:${actionName}`);

  const ro = (label: string, value: string | null | undefined) => (
    <Field label={label}>
      <Input className={compact} readOnly value={value || "—"} />
    </Field>
  );

  const lineCols: ColDef<Line>[] = [
    { field: "lineNumber", headerName: "Line", width: 65 },
    { field: "inventoryItem", headerName: "Inventory Item", width: 190 },
    { field: "description", headerName: "Description", flex: 1, minWidth: 200 },
    { field: "orderedQuantity", headerName: "Ordered Qty", width: 120, type: "rightAligned" },
    { field: "previouslyReceived", headerName: "Prev. Received", width: 130, type: "rightAligned" },
    { field: "openQuantity", headerName: "Open Qty", width: 115, type: "rightAligned" },
    { field: "receivedQuantity", headerName: "Received Qty", width: 125, type: "rightAligned" },
    { field: "acceptedQuantity", headerName: "Accepted Qty", width: 125, type: "rightAligned" },
    { field: "rejectedQuantity", headerName: "Rejected Qty", width: 125, type: "rightAligned" },
    { field: "returnedQuantity", headerName: "Returned Qty", width: 125, type: "rightAligned" },
    { field: "netReceivedQuantity", headerName: "Net Received Qty", width: 140, type: "rightAligned" },
    { field: "billedQuantity", headerName: "Billed Qty", width: 115, type: "rightAligned" },
    {
      field: "outstandingBillingQuantity",
      headerName: "Outstanding Billing Qty",
      width: 165,
      type: "rightAligned",
    },
    {
      field: "billingStatus",
      headerName: "Billing Status",
      width: 150,
      cellRenderer: (p: { value?: string }) => (p.value ? <StatusBadge status={p.value} /> : "—"),
    },
    { field: "uom", headerName: "UOM", width: 85 },
    { field: "warehouse", headerName: "Warehouse", width: 155 },
    { field: "location", headerName: "Location", width: 130 },
    {
      field: "unitCost",
      headerName: "Unit Cost",
      width: 135,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
    {
      field: "total",
      headerName: "Total",
      width: 145,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
  ];

  const poLineCols: ColDef<PoLine>[] = [
    { field: "lineNumber", headerName: "#", width: 65 },
    { field: "description", headerName: "Description", flex: 1, minWidth: 210 },
    { field: "quantity", headerName: "Ordered", width: 115, type: "rightAligned" },
    { field: "receivedQuantity", headerName: "Received", width: 115, type: "rightAligned" },
    { field: "returnedQuantity", headerName: "Returned", width: 115, type: "rightAligned" },
    { field: "openQuantity", headerName: "Open", width: 115, type: "rightAligned" },
    {
      field: "unitPrice",
      headerName: "Unit Price",
      width: 135,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
    {
      field: "status",
      headerName: "Status",
      width: 140,
      cellRenderer: (p: { value?: string }) => (p.value ? <StatusBadge status={p.value} /> : "—"),
    },
  ];

  return (
    <div className="hz-root space-y-4">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Procurement" },
          { label: "Purchase Receipts", to: "/procurement/purchase-receipts" },
          { label: record.receiptNumber },
        ]}
      />

      {busy && (
        <p className="rounded border bg-white p-2 text-sm" role="status">
          Memproses…
        </p>
      )}
      {!busy && fetcher.data?.message && (
        <p
          role="alert"
          className={`rounded border p-2 text-sm ${
            fetcher.data.success
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {fetcher.data.message}
        </p>
      )}

      <PrScreen
        title={record.receiptNumber}
        status={record.status}
        tabs={tabs}
        toolbar={
          <>
            <Button small onClick={() => navigate("/procurement/purchase-receipts")}>
              Back
            </Button>
            <Button
              small
              onClick={() => navigate(`/procurement/purchase-orders/${record.purchaseOrderId}`)}
            >
              View Purchase Order
            </Button>
            {can("edit") && record.status === "DRAFT" && record.approvalStatus !== "PENDING" && (
              <Button
                small
                onClick={() => navigate(`/procurement/purchase-receipts/edit/${record.id}`)}
              >
                Edit
              </Button>
            )}
            {can("submit") &&
              record.requireApproval &&
              ["DRAFT", "CONFIRMED"].includes(record.status) &&
              record.approvalStatus !== "PENDING" &&
              record.approvalStatus !== "APPROVED" && (
                <Button
                  small
                  variant="emph"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Ajukan Purchase Receipt ini untuk approval?")) {
                      fetcher.submit({ intent: "submit" }, { method: "post" });
                    }
                  }}
                >
                  Submit for Approval
                </Button>
              )}
            {can("confirm") && record.status === "DRAFT" && (
              <Button
                small
                variant="emph"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Confirm Purchase Receipt ini?")) {
                    fetcher.submit({ intent: "confirm" }, { method: "post" });
                  }
                }}
              >
                Confirm
              </Button>
            )}
            {can("post") &&
              record.status === "CONFIRMED" &&
              (!record.requireApproval || record.approvalStatus === "APPROVED") && (
                <Button
                  small
                  variant="emph"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Post Purchase Receipt ke Inventory?")) {
                      fetcher.submit({ intent: "post" }, { method: "post" });
                    }
                  }}
                >
                  Post
                </Button>
              )}
            {can("cancel") && record.status === "CONFIRMED" && (
              <Button
                small
                variant="reject"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Batalkan Purchase Receipt ini?")) {
                    fetcher.submit({ intent: "cancel" }, { method: "post" });
                  }
                }}
              >
                Cancel
              </Button>
            )}
          </>
        }
        columns={[
          <>
            {ro("Receipt Number", record.receiptNumber)}
            {ro("Receipt Date", record.receiptDate)}
            {ro("Purchase Order", record.orderNumber)}
            {ro("Vendor", `${record.vendorCode} - ${record.vendorName}`)}
            <Field label="Receipt Status">
              <div className="pt-1">
                <StatusBadge status={record.status} />
              </div>
            </Field>
            <Field label="Billing Status">
              <div className="pt-1">
                <StatusBadge status={record.billingStatus} />
              </div>
            </Field>
            <Field label="Approval Status">
              <div className="pt-1">
                {record.approvalStatus ? <StatusBadge status={record.approvalStatus} /> : "—"}
              </div>
            </Field>
          </>,
          <>
            {ro("PO Date", record.orderDate)}
            {ro("PO Status", record.poStatus)}
            {ro("Vendor Delivery Ref.", record.vendorDeliveryRef)}
            {ro("Description", record.description)}
          </>,
          <>
            {ro("Total Ordered", record.summary.totalOrdered)}
            {ro("Current Received", record.summary.currentReceived)}
            {ro("Accepted Qty", record.summary.acceptedQuantity)}
            {ro("Returned Qty", record.summary.returnedQuantity)}
            {ro("Net Received Qty", record.summary.netReceivedQuantity)}
            {ro("Billed Qty", record.summary.billedQuantity)}
            {ro("Outstanding Billing Qty", record.summary.outstandingBillingQuantity)}
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<Line>
              title={`Receipt Lines (${record.lines.length})`}
              rowData={record.lines}
              columnDefs={lineCols}
              getRowId={(p) => p.data.id}
            />
          ),
          orders: (
            <div className="space-y-3">
              <div className="grid gap-3 md:grid-cols-3">
                {ro("PO Number", record.orderNumber)}
                {ro("PO Date", record.orderDate)}
                {ro("PO Status", record.poStatus)}
              </div>
              <PrGrid<PoLine>
                title={`Purchase Order Lines (${record.poLines.length})`}
                rowData={record.poLines}
                columnDefs={poLineCols}
                getRowId={(p) => p.data.id}
              />
            </div>
          ),
          apBills: (
            <div className="overflow-x-auto rounded border border-[#E2E8F0]">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F7FAFC] text-left text-xs font-medium text-[#4A5568]">
                    <th className="px-3 py-2">Bill #</th>
                    <th className="px-3 py-2">Vendor Invoice #</th>
                    <th className="px-3 py-2">Bill Date</th>
                    <th className="px-3 py-2 text-right">Allocated Qty</th>
                    <th className="px-3 py-2 text-right">Allocated Amount</th>
                    <th className="px-3 py-2 text-right">Bill Grand Total</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {record.apBills.length ? (
                    record.apBills.map((b) => (
                      <tr key={b.id} className="hover:bg-[#F7FAFC]">
                        <td className="px-3 py-2 font-medium text-[#0070f2]">
                          <Link to={`/ap/vendor-invoices/${b.id}`} className="hover:underline">
                            {b.billNumber}
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-[#4A5568]">{b.vendorInvoiceNumber}</td>
                        <td className="px-3 py-2 text-[#4A5568]">{b.billDate ?? "—"}</td>
                        <td className="px-3 py-2 text-right text-[#1A202C]">
                          {b.allocatedQuantity}
                        </td>
                        <td className="px-3 py-2 text-right text-[#1A202C]">
                          {money(b.allocatedAmount)}
                        </td>
                        <td className="px-3 py-2 text-right text-[#1A202C]">
                          {money(b.grandTotal)}
                        </td>
                        <td className="px-3 py-2">
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-3 py-4 text-center text-[#718096]">
                        Belum ada AP Bill yang menggunakan Receipt ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ),
          approvals: (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded border border-[#E2E8F0]">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F7FAFC] text-left text-xs font-medium text-[#4A5568]">
                      <th className="px-3 py-2">Cycle</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Submitted</th>
                      <th className="px-3 py-2">Completed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {record.approvalCycles.length ? (
                      record.approvalCycles.map((c) => (
                        <tr key={c.cycleNumber} className="hover:bg-[#F7FAFC]">
                          <td className="px-3 py-2 font-medium text-[#1A202C]">Cycle {c.cycleNumber}</td>
                          <td className="px-3 py-2">
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="px-3 py-2 text-xs text-[#718096]">
                            {fmtDateTime(c.submittedAt)}
                          </td>
                          <td className="px-3 py-2 text-xs text-[#718096]">
                            {fmtDateTime(c.completedAt)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-3 py-4 text-center text-[#718096]">
                          Belum ada approval cycle.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="overflow-x-auto rounded border border-[#E2E8F0]">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F7FAFC] text-left text-xs font-medium text-[#4A5568]">
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Actor</th>
                      <th className="px-3 py-2">Description</th>
                      <th className="px-3 py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {record.approvalHistory.length ? (
                      record.approvalHistory.map((h) => (
                        <tr key={h.id} className="hover:bg-[#F7FAFC]">
                          <td className="px-3 py-2 font-medium">{h.action}</td>
                          <td className="px-3 py-2 text-[#4A5568]">{h.actor}</td>
                          <td className="px-3 py-2 text-[#4A5568]">{h.description || "—"}</td>
                          <td className="px-3 py-2 text-xs text-[#718096]">
                            {fmtDateTime(h.createdAt)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-3 py-4 text-center text-[#718096]">
                          Belum ada riwayat approval.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ),
          audit: (
            <div className="grid max-w-2xl gap-3 md:grid-cols-2">
              {ro("Confirmed At", fmtDateTime(record.confirmedAt))}
              {ro("Posted At", fmtDateTime(record.postedAt))}
              {ro("Posted By", record.postedBy)}
              {ro("Created At", fmtDateTime(record.createdAt))}
              {ro("Updated At", fmtDateTime(record.updatedAt))}
            </div>
          ),
        }}
      />
    </div>
  );
}
