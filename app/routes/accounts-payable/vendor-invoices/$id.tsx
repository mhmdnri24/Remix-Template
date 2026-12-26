import { useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { compact, Field, money, PrGrid, PrScreen, StatusBadge } from "~/components/PrUi";
import { requirePermission } from "~/.server/session";
import {
  loadVendorInvoice,
  postVendorInvoice,
  submitVendorInvoice,
  syncApBillApprovalOutcome,
  voidVendorInvoice,
} from "./vendor-invoice.server";

const base = "ap.vendor_invoices";

export async function loader({ request, params }: { request: Request; params: { id?: string } }) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId || !params.id) throw new Response("Invalid request.", { status: 400 });
  await syncApBillApprovalOutcome(user.companyId, params.id);
  const record = await loadVendorInvoice(user.companyId, params.id);
  if (!record) throw new Response("Vendor Invoice tidak ditemukan.", { status: 404 });
  return { record, permissions: user.permissions };
}

export async function action({ request, params }: { request: Request; params: { id?: string } }) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (!params.id) throw new Response("Invalid request.", { status: 400 });

  const permMap: Record<string, string> = {
    submit: `${base}:update`,
    post: `${base}:post`,
    void: `${base}:delete`,
  };
  const perm = permMap[intent];
  if (!perm) return { success: false, message: "Action tidak dikenal." };

  const user = await requirePermission(request, perm);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  try {
    if (intent === "submit") {
      const res = await submitVendorInvoice(user.companyId, user.id, params.id);
      return { success: true, message: `Status berubah menjadi ${res.status}.` };
    }
    if (intent === "post") {
      await postVendorInvoice(user.companyId, user.id, params.id);
      return { success: true, message: "Vendor Invoice berhasil di-post ke GL." };
    }
    if (intent === "void") {
      const reason = String(form.get("voidReason") ?? "");
      await voidVendorInvoice(user.companyId, user.id, params.id, reason);
      return { success: true, message: "Vendor Invoice berhasil di-void." };
    }
    return { success: false, message: "Action tidak dikenal." };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Gagal." };
  }
}

type Line = NonNullable<Awaited<ReturnType<typeof loadVendorInvoice>>>["lines"][number];

export default function VendorInvoiceDetailRoute() {
  const { record, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");

  const busy = fetcher.state !== "idle";
  const can = (a: string) => permissions.includes(`${base}:${a}`);

  const ro = (label: string, value: string | null | undefined) => (
    <Field label={label}>
      <Input className={compact} readOnly value={value || "—"} />
    </Field>
  );

  const lineCols: ColDef<Line>[] = [
    { field: "lineNumber", headerName: "#", width: 65 },
    { field: "description", headerName: "Description", flex: 1, minWidth: 200 },
    { field: "accountLabel", headerName: "Account", width: 220 },
    { field: "quantity", headerName: "Qty", width: 105, type: "rightAligned" },
    {
      field: "unitCost",
      headerName: "Unit Cost",
      width: 130,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
    { field: "taxCode", headerName: "Tax", width: 95 },
    {
      field: "lineTotal",
      headerName: "Total",
      width: 140,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
  ];

  return (
    <div className="hz-root space-y-4">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Accounts Payable" },
          { label: "Vendor Invoices", to: "/ap/vendor-invoices" },
          { label: record.billNumber },
        ]}
      />
      {fetcher.data?.message && (
        <p
          className={`rounded border p-2 text-sm ${
            fetcher.data.success ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"
          }`}
        >
          {fetcher.data.message}
        </p>
      )}
      <PrScreen
        title={record.billNumber}
        status={record.status}
        tabs={[
          { id: "details", label: "Lines" },
          { id: "payments", label: "Payments & Journal" },
          { id: "approvals", label: "Approvals" },
          { id: "audit", label: "Audit" },
        ]}
        toolbar={
          <>
            <Button small onClick={() => navigate("/ap/vendor-invoices")}>
              Back
            </Button>
            {can("update") && ["DRAFT", "REJECTED"].includes(record.status) && (
              <Button small onClick={() => navigate(`/ap/vendor-invoices/edit/${record.id}`)}>
                Edit
              </Button>
            )}
            {can("update") && ["DRAFT", "REJECTED"].includes(record.status) && (
              <Button
                small
                variant="emph"
                disabled={busy}
                onClick={() => fetcher.submit({ intent: "submit" }, { method: "post" })}
              >
                Submit
              </Button>
            )}
            {can("post") && record.status === "APPROVED" && (
              <Button
                small
                variant="emph"
                disabled={busy}
                onClick={() => fetcher.submit({ intent: "post" }, { method: "post" })}
              >
                Post GL
              </Button>
            )}
            {can("delete") && ["REJECTED", "APPROVED", "POSTED"].includes(record.status) && (
              <Button small variant="reject" disabled={busy} onClick={() => setVoidOpen(true)}>
                Void
              </Button>
            )}
          </>
        }
        columns={[
          <>
            {ro("Bill Number", record.billNumber)}
            {ro("Vendor Invoice #", record.vendorInvoiceNumber)}
            {ro("Vendor", record.vendorName)}
            {ro("Payment Term", record.paymentTermName)}
          </>,
          <>
            {ro("Bill Date", record.billDate)}
            {ro("Due Date", record.dueDate)}
            {ro("Currency", record.currencyCode)}
            {ro("Description", record.description)}
            <Field label="Approval Status">
              <div className="pt-1">
                {record.approvalStatus ? <StatusBadge status={record.approvalStatus} /> : "—"}
              </div>
            </Field>
          </>,
          <>
            {ro("Subtotal", money(record.subtotal))}
            {ro("Discount", money(record.discountTotal))}
            {ro("Tax Total", money(record.taxTotal))}
            {ro("Grand Total", money(record.grandTotal))}
            {ro("Paid", money(record.paidAmount))}
            {ro("Outstanding", money(record.outstandingAmount))}
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<Line>
              title={`Invoice Lines (${record.lines.length})`}
              rowData={record.lines}
              columnDefs={lineCols}
              getRowId={(p) => p.data.id}
            />
          ),
          payments: (
            <div className="grid max-w-2xl gap-3 md:grid-cols-2">
              {ro("Journal Entry ID", record.journalEntryId)}
              {ro("Payment Applications", String(record.paymentApplications.length))}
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
                          <td className="px-3 py-2 font-medium text-[#1A202C]">
                            Cycle {c.cycleNumber}
                          </td>
                          <td className="px-3 py-2">
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="px-3 py-2 text-xs text-[#718096]">
                            {c.submittedAt ? new Date(c.submittedAt).toLocaleString("id-ID") : "—"}
                          </td>
                          <td className="px-3 py-2 text-xs text-[#718096]">
                            {c.completedAt ? new Date(c.completedAt).toLocaleString("id-ID") : "—"}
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
                            {new Date(h.createdAt).toLocaleString("id-ID")}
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
              {ro("Submitted At", record.submittedAt)}
              {ro("Approved At", record.approvedAt)}
              {ro("Posted At", record.postedAt)}
              {ro("Voided At", record.voidedAt)}
              {ro("Void Reason", record.voidReason)}
            </div>
          ),
        }}
      />

      <Dialog
        open={voidOpen}
        title="Void Vendor Invoice"
        confirmLabel="Confirm Void"
        onClose={() => {
          setVoidOpen(false);
          setVoidReason("");
        }}
        onConfirm={() => {
          if (!voidReason.trim()) return;
          fetcher.submit({ intent: "void", voidReason: voidReason.trim() }, { method: "post" });
          setVoidOpen(false);
          setVoidReason("");
        }}
      >
        <div className="space-y-2">
          <p className="text-sm">
            Masukkan alasan void untuk <b>{record.billNumber}</b>:
          </p>
          <Input
            className={compact}
            value={voidReason}
            onChange={(e: { target: { value: string } }) => setVoidReason(e.target.value)}
            placeholder="Contoh: Salah input nominal / faktur dibatalkan vendor"
          />
        </div>
      </Dialog>
    </div>
  );
}