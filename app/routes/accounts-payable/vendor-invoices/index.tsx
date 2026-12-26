import { useMemo, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import type { AgGridReact } from "ag-grid-react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input, Select } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { compact, money, PrGrid, StatusBadge } from "~/components/PrUi";
import { requirePermission } from "~/.server/session";
import { deleteVendorInvoiceDraft, loadVendorInvoices } from "./vendor-invoice.server";

const base = "ap.vendor_invoices";

export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  return { rows: await loadVendorInvoices(user.companyId), permissions: user.permissions };
}

export async function action({ request }: { request: Request }) {
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const user = await requirePermission(request, `${base}:delete`);
  if (!user.companyId || !id) return { success: false, message: "Request tidak valid." };
  try {
    await deleteVendorInvoiceDraft(user.companyId, user.id, id);
    return { success: true, message: "Draft Vendor Invoice dihapus." };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Gagal hapus." };
  }
}

type Row = Awaited<ReturnType<typeof loadVendorInvoices>>[number];

export default function VendorInvoiceListRoute() {
  const { rows, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const gridRef = useRef<AgGridReact<Row>>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null);

  const filtered = useMemo(
    () => rows.filter((r) => (!statusFilter ? true : r.status === statusFilter)),
    [rows, statusFilter],
  );

  const cols = useMemo<ColDef<Row>[]>(
    () => [
      {
        field: "billNumber",
        headerName: "Bill Number",
        pinned: "left",
        width: 165,
        cellRenderer: (p: { data?: Row }) =>
          p.data && (
            <button
              type="button"
              className="fiori-link font-semibold"
              onClick={() => navigate(`/ap/vendor-invoices/${p.data?.id}`)}
            >
              {p.data.billNumber}
            </button>
          ),
      },
      { field: "vendorInvoiceNumber", headerName: "Vendor Invoice #", width: 165 },
      { field: "vendorName", headerName: "Vendor", flex: 1, minWidth: 190 },
      { field: "billDate", headerName: "Bill Date", width: 125 },
      { field: "dueDate", headerName: "Due Date", width: 125 },
      { field: "currencyCode", headerName: "Curr", width: 85 },
      {
        field: "grandTotal",
        headerName: "Grand Total",
        width: 145,
        type: "rightAligned",
        valueFormatter: (p) => money(p.value),
      },
      {
        field: "paidAmount",
        headerName: "Paid",
        width: 135,
        type: "rightAligned",
        valueFormatter: (p) => money(p.value),
      },
      {
        field: "outstandingAmount",
        headerName: "Outstanding",
        width: 140,
        type: "rightAligned",
        valueFormatter: (p) => money(p.value),
      },
      {
        field: "status",
        headerName: "Status",
        width: 155,
        cellRenderer: (p: { data?: Row }) => p.data && <StatusBadge status={p.data.status} />,
      },
      {
        field: "approvalStatus",
        headerName: "Approval",
        width: 145,
        cellRenderer: (p: { data?: Row }) =>
          p.data?.approvalStatus ? <StatusBadge status={p.data.approvalStatus} /> : "—",
      },
      {
        headerName: "Actions",
        colId: "actions",
        pinned: "right",
        width: 130,
        cellRenderer: (p: { data?: Row }) => {
          const row = p.data;
          if (!row) return null;
          return (
            <div className="flex h-full items-center gap-1">
              <Button
                type="button"
                small
                iconOnly
                variant="default"
                onClick={() => navigate(`/ap/vendor-invoices/${row.id}`)}
              >
                <Eye size={16} />
              </Button>
              {permissions.includes(`${base}:update`) &&
                ["DRAFT", "REJECTED"].includes(row.status) && (
                  <Button
                    type="button"
                    small
                    iconOnly
                    variant="default"
                    onClick={() => navigate(`/ap/vendor-invoices/edit/${row.id}`)}
                  >
                    <Pencil size={16} />
                  </Button>
                )}
              {permissions.includes(`${base}:delete`) && row.status === "DRAFT" && (
                <Button
                  type="button"
                  small
                  iconOnly
                  variant="reject"
                  onClick={() => setPendingDelete(row)}
                >
                  <Trash2 size={16} />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [navigate, permissions],
  );

  return (
    <div className="hz-root space-y-4">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Accounts Payable" },
            { label: "Vendor Invoices" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Vendor Invoices</h1>
      </div>

      {fetcher.data?.message && (
        <div
          className={`rounded border p-2.5 text-sm ${
            fetcher.data.success
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {fetcher.data.message}
        </div>
      )}

      <div className="flex flex-wrap gap-2 rounded-lg border border-[#d5dce3] bg-white p-2.5">
        <Select
          className={`${compact} !w-48`}
          value={statusFilter}
          onChange={(e: { target: { value: string } }) => setStatusFilter(e.target.value)}
        >
          <option value="">All Status</option>
          <option value="DRAFT">DRAFT</option>
          <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="POSTED">POSTED</option>
          <option value="PARTIALLY_PAID">PARTIALLY_PAID</option>
          <option value="PAID">PAID</option>
          <option value="VOIDED">VOIDED</option>
        </Select>
      </div>

      <PrGrid<Row>
        gridRef={gridRef}
        title={`Vendor Invoices (${filtered.length})`}
        actions={
          <>
            <Input
              className={`${compact} !w-52`}
              placeholder="Search..."
              value={search}
              onChange={(e: { target: { value: string } }) => setSearch(e.target.value)}
            />
            {permissions.includes(`${base}:create`) && (
              <button
                type="button"
                className="fiori-grid-action-btn font-semibold"
                onClick={() => navigate("/ap/vendor-invoices/new")}
              >
                + Create
              </button>
            )}
          </>
        }
        rowData={filtered}
        columnDefs={cols}
        getRowId={(p) => p.data?.id}
        quickFilterText={search}
        pagination
        paginationPageSize={10}
      />

      <Dialog
        open={pendingDelete !== null}
        title="Delete Draft Invoice"
        confirmLabel="Delete"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) fetcher.submit({ id: pendingDelete.id }, { method: "post" });
          setPendingDelete(null);
        }}
      >
        {pendingDelete && (
          <p className="text-sm">
            Hapus draft <b>{pendingDelete.billNumber}</b>?
          </p>
        )}
      </Dialog>
    </div>
  );
}