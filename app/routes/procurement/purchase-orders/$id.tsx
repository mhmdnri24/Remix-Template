import { useState } from "react";
import { Link, useFetcher, useLoaderData, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { requirePermission } from "~/.server/session";
import {
  cancelPurchaseOrder,
  getPurchaseOrder,
  submitPurchaseOrder,
  syncPurchaseOrderApprovalOutcome,
} from "./purchase-order.server";
 
import { compact, Field, money, PrGrid, PrScreen, StatusBadge } from "~/components/PrUi";

const base = "procurement.purchase_orders";

const tabs = [
  { id: "details", label: "PO Lines" },
  { id: "commercial", label: "Source & Terms" },
  { id: "receipts", label: "Receipts" },
  { id: "apBills", label: "AP Bills" },
  { id: "amendments", label: "Amendments" },
  { id: "approvals", label: "Approvals" },
  { id: "other", label: "Other" },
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
  await syncPurchaseOrderApprovalOutcome(user.companyId, params.id);
  const record = await getPurchaseOrder(user.companyId, params.id);
  if (!record) throw new Response("Purchase Order tidak ditemukan.", { status: 404 });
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

  const permission = intent === "submit" ? `${base}:submit` : `${base}:cancel`;
  const user = await requirePermission(request, permission);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  try {
    if (intent === "submit") {
      const res = await submitPurchaseOrder(user.companyId, user.id, params.id);
      return { success: true, message: res.message };
    }
    if (intent === "cancel") {
      await cancelPurchaseOrder(user.companyId, params.id, String(form.get("reason") ?? ""));
      return { success: true, message: "Purchase Order dibatalkan." };
    }
    return { success: false, message: "Action tidak dikenal." };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Operasi gagal.",
    };
  }
}

type Line = NonNullable<Awaited<ReturnType<typeof getPurchaseOrder>>>["lines"][number];

const fmtDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("id-ID") : "—";

export default function PurchaseOrderDetailRoute() {
  const { record, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const [reason, setReason] = useState("");
  const busy = fetcher.state !== "idle";
  const can = (actionName: string) => permissions.includes(`${base}:${actionName}`);
  const isEditableStatus = ["DRAFT", "REJECTED"].includes(record.status);
  const canCancel = ["DRAFT", "PENDING_APPROVAL"].includes(record.status);

  const ro = (label: string, value: string | null | undefined) => (
    <Field label={label}>
      <Input className={compact} readOnly value={value || "—"} />
    </Field>
  );

  const lineCols: ColDef<Line>[] = [
    { field: "lineNumber", headerName: "#", width: 65 },
    { field: "sourceRef", headerName: "Source Ref.", width: 145 },
    { field: "inventoryItem", headerName: "Inventory Item", width: 190 },
    { field: "description", headerName: "Description", flex: 1, minWidth: 220 },
    { field: "branch", headerName: "Branch", width: 145 },
    { field: "warehouse", headerName: "Warehouse", width: 155 },
    { field: "uom", headerName: "UOM", width: 95 },
    { field: "quantity", headerName: "Ordered Qty", width: 120, type: "rightAligned" },
    { field: "receivedQuantity", headerName: "Received Qty", width: 120, type: "rightAligned" },
    { field: "returnedQuantity", headerName: "Returned Qty", width: 120, type: "rightAligned" },
    { field: "netReceivedQuantity", headerName: "Net Received Qty", width: 135, type: "rightAligned" },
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
    {
      field: "unitPrice",
      headerName: "Unit Price",
      width: 140,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
    {
      field: "discountAmount",
      headerName: "Discount",
      width: 130,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
    { field: "taxCode", headerName: "Tax Code", width: 115 },
    {
      field: "taxAmount",
      headerName: "Tax",
      width: 130,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
    {
      field: "lineTotal",
      headerName: "Line Total",
      width: 150,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
    { field: "account", headerName: "Account", width: 185 },
    { field: "requiredDate", headerName: "Req. Date", width: 120 },
    { field: "shipToAddress", headerName: "Ship To", width: 170 },
    {
      field: "status",
      headerName: "Status",
      width: 135,
      cellRenderer: (p: { value?: string }) => (p.value ? <StatusBadge status={p.value} /> : "—"),
    },
  ];

  return (
    <div className="hz-root space-y-4">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Procurement" },
          { label: "Purchase Orders", to: "/procurement/purchase-orders" },
          { label: record.orderNumber },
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
        title={record.orderNumber}
        status={record.status}
        tabs={tabs}
        toolbar={
          <>
            <Button small onClick={() => navigate("/procurement/purchase-orders")}>
              Back
            </Button>
            {can("update") && isEditableStatus && (
              <Button
                small
                onClick={() => navigate(`/procurement/purchase-orders/${record.id}/edit`)}
              >
                Edit
              </Button>
            )}
            {can("submit") && isEditableStatus && (
              <Button
                small
                variant="emph"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Submit Purchase Order untuk approval?")) {
                    fetcher.submit({ intent: "submit" }, { method: "post" });
                  }
                }}
              >
                Submit for Approval
              </Button>
            )}
            {can("cancel") && canCancel && (
              <Button
                small
                variant="reject"
                disabled={busy || !reason.trim()}
                onClick={() => {
                  if (window.confirm("Batalkan Purchase Order ini?")) {
                    fetcher.submit({ intent: "cancel", reason }, { method: "post" });
                  }
                }}
              >
                Cancel PO
              </Button>
            )}
          </>
        }
        columns={[
          <>
            {ro("Order Number", record.orderNumber)}
            {ro("Order Date", record.orderDate)}
            {ro("Expected Date", record.expectedDate)}
            {ro("Vendor", `${record.vendorCode} - ${record.vendorName}`)}
            {ro("Buyer", record.buyerName)}
            <Field label="Receipt Status">
              <div className="pt-1">
                <StatusBadge status={record.billingSummary.receiptStatus} />
              </div>
            </Field>
            <Field label="Billing Status">
              <div className="pt-1">
                <StatusBadge status={record.billingSummary.billingStatus} />
              </div>
            </Field>
            <Field label="Closure Status">
              <div className="pt-1">
                <StatusBadge status={record.billingSummary.closureStatus} />
              </div>
            </Field>
            <Field label="Approval Status">
              <div className="pt-1">
                {record.approvalStatus ? <StatusBadge status={record.approvalStatus} /> : "—"}
              </div>
            </Field>
          </>,
          <>
            {ro("Source", record.sourceLabel)}
            {ro("Vendor Ref. No.", record.vendorReferenceNumber)}
            {ro("Currency", `${record.currencyCode} (Rate ${record.exchangeRate})`)}
            {ro("Cost Center", record.costCenter)}
            {ro("Payment Term", record.paymentTerm)}
            {ro("Shipping Method", record.shippingMethod)}
            {ro("Revision", String(record.revisionNumber))}
          </>,
          <>
            {ro("Order Amount", money(record.billingSummary.orderAmount))}
            {ro("Received Amount", money(record.billingSummary.receivedAmount))}
            {ro("Billed Amount", money(record.billingSummary.billedAmount))}
            {ro("Outstanding Billing", money(record.billingSummary.outstandingBillingAmount))}
            {ro("Subtotal", money(record.subtotal))}
            {ro("Discount", money(record.discountTotal))}
            {ro("Tax", money(record.taxTotal))}
            {ro("Freight", money(record.freightAmount))}
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<Line>
              title={`Purchase Order Lines (${record.lines.length})`}
              rowData={record.lines}
              columnDefs={lineCols}
              getRowId={(p) => p.data.id}
            />
          ),
          commercial: (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                {ro("Source Type", record.sourceType)}
                {ro("Award ID", record.awardId)}
                {ro("Direct Purchase ID", record.directPurchaseId)}
                {ro("Vendor Ref. No.", record.vendorReferenceNumber)}
                {ro("Buyer", record.buyerName)}
                {ro("Revision", String(record.revisionNumber))}
                {ro("Payment Term", record.paymentTerm)}
                {ro("Shipping Method", record.shippingMethod)}
                {ro("Submitted At", fmtDateTime(record.submittedAt))}
              </div>
              {ro("Description", record.description)}
              <div className="grid gap-3 md:grid-cols-2 text-sm">
                <div className="rounded border p-3">
                  <div className="mb-2 font-semibold">Related Requisitions</div>
                  {record.related.requisitions.length ? (
                    record.related.requisitions.map((r) => (
                      <div key={r.id} className="flex items-center justify-between py-1">
                        <span>{r.number}</span>
                        <StatusBadge status={r.status} />
                      </div>
                    ))
                  ) : (
                    <p className="text-[#718096]">Tidak ada PRQ terkait.</p>
                  )}
                </div>
                <div className="rounded border p-3">
                  <div className="mb-2 font-semibold">Related Quotations</div>
                  {record.related.quotations.length ? (
                    record.related.quotations.map((q) => (
                      <div key={q.id} className="flex items-center justify-between py-1">
                        <span>{q.number}</span>
                        <StatusBadge status={q.status} />
                      </div>
                    ))
                  ) : (
                    <p className="text-[#718096]">Tidak ada Quotation terkait.</p>
                  )}
                </div>
              </div>
            </div>
          ),
          receipts: (
           <div className="overflow-x-auto rounded border border-[#E2E8F0]">
  <table className="w-full border-collapse text-sm">
    <thead>
      <tr className="border-b border-[#E2E8F0] bg-[#F7FAFC] text-left text-xs font-medium text-[#4A5568]">
        <th className="px-3 py-2">Receipt #</th>
        <th className="px-3 py-2">Tanggal</th>
        <th className="px-3 py-2">Ref</th>
        <th className="px-3 py-2">Status</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-[#E2E8F0]">
      {record.receipts.length ? (
        record.receipts.map((r) => (
          <tr key={r.id} className="hover:bg-[#F7FAFC]">
            <td className="px-3 py-2 font-medium text-[#0070f2]">
              <Link to={`/procurement/purchase-receipts/${r.id}`} className="hover:underline">
                {r.receiptNumber}
              </Link>
            </td>
            <td className="px-3 py-2 text-[#4A5568]">{r.receiptDate ?? "—"}</td>
            <td className="px-3 py-2 text-[#4A5568]">{r.vendorDeliveryRef || "—"}</td>
            <td className="px-3 py-2">
              <StatusBadge status={r.status} />
            </td>
          </tr>
        ))
      ) : (
        <tr>
          <td colSpan={4} className="px-3 py-4 text-center text-[#718096]">
            Belum ada Purchase Receipt.
          </td>
        </tr>
      )}
    </tbody>
  </table>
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
                      <td colSpan={6} className="px-3 py-4 text-center text-[#718096]">
                        Belum ada AP Bill terkait.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ),
          amendments: (
            <div className="space-y-2 text-sm">
              {record.amendments.length ? (
                record.amendments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between border-b py-2">
                    <span className="font-medium">
                      {a.amendmentNumber} (Rev {a.revisionNumber})
                    </span>
                    <span>{a.amendmentDate ?? "—"}</span>
                    <span>{a.reason}</span>
                    <StatusBadge status={a.status} />
                  </div>
                ))
              ) : (
                <p className="text-[#718096]">Belum ada PO Amendment.</p>
              )}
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
            <td className="px-3 py-2 text-xs text-[#718096]">{fmtDateTime(h.createdAt)}</td>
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
          other: (
            <div className="max-w-xl space-y-3">
              {ro("PO ID", record.id)}
              {ro("Status", record.status)}
              {can("cancel") && canCancel ? (
                <Field label="Cancellation reason *">
                  <Input
                    className={compact}
                    value={reason}
                    onChange={(e: { target: { value: string } }) => setReason(e.target.value)}
                    placeholder="Reason for cancellation"
                  />
                </Field>
              ) : (
                <p className="text-sm text-[#718096]">Tidak ada aksi tambahan.</p>
              )}
            </div>
          ),
        }}
      />
    </div>
  );
}