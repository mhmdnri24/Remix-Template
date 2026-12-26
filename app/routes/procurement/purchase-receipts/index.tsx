import { useMemo, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import type { AgGridReact } from "ag-grid-react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input, Select } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import type { ButtonVariant } from "~/components/horizon-ui-kit/components/Button";
import { compact, PrGrid, StatusBadge } from "~/components/PrUi";
import { requirePermission } from "~/.server/session";
import {
  deletePurchaseReceiptDraft,
  loadPurchaseReceipts,
} from "./purchase-receipt.server";

const base = "procurement.purchase_receipts";

export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  return {
    rows: await loadPurchaseReceipts(user.companyId),
    permissions: user.permissions,
  };
}

export async function action({ request }: { request: Request }) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const id = String(form.get("id") ?? "");
  if (!id) return { success: false, message: "ID tidak valid." };

  const user = await requirePermission(request, `${base}:delete`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  try {
    if (intent === "delete") {
      await deletePurchaseReceiptDraft(user.companyId, id);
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

type Row = Awaited<ReturnType<typeof loadPurchaseReceipts>>[number];

export default function PurchaseReceiptListRoute() {
  const { rows, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const gridRef = useRef<AgGridReact<Row>>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [vendorFilter, setVendorFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null);
  const busy = fetcher.state !== "idle";

  const vendors = useMemo(
    () => [...new Map(rows.map((r) => [r.vendorId, r.vendorName])).entries()],
    [rows],
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((r) => {
        if (statusFilter && r.status !== statusFilter) return false;
        if (vendorFilter && r.vendorId !== vendorFilter) return false;
        if (dateFrom && (r.receiptDate ?? "") < dateFrom) return false;
        return true;
      }),
    [rows, statusFilter, vendorFilter, dateFrom],
  );

  const cols = useMemo<ColDef<Row>[]>(
    () => [
      {
        field: "receiptNumber",
        headerName: "Receipt Number",
        pinned: "left",
        width: 170,
        cellRenderer: (p: { data?: Row }) =>
          p.data && (
            <button
              type="button"
              className="fiori-link font-semibold"
              onClick={() => navigate(`/procurement/purchase-receipts/${p.data?.id}`)}
            >
              {p.data.receiptNumber}
            </button>
          ),
      },
      { field: "receiptDate", headerName: "Receipt Date", width: 130 },
      { field: "orderNumber", headerName: "PO Number", width: 155 },
      { field: "vendorName", headerName: "Vendor", flex: 1, minWidth: 185 },
      { field: "vendorDeliveryRef", headerName: "Delivery Ref.", width: 150 },
      { field: "totalLines", headerName: "Lines", width: 90, type: "rightAligned" },
      { field: "totalReceived", headerName: "Received", width: 120, type: "rightAligned" },
      { field: "totalAccepted", headerName: "Accepted", width: 120, type: "rightAligned" },
      { field: "totalRejected", headerName: "Rejected", width: 120, type: "rightAligned" },
      {
        field: "status",
        headerName: "Status",
        width: 145,
        cellRenderer: (p: { data?: Row }) => p.data && <StatusBadge status={p.data.status} />,
      },
      {
        field: "approvalStatus",
        headerName: "Approval",
        width: 140,
        cellRenderer: (p: { data?: Row }) =>
          p.data?.approvalStatus ? <StatusBadge status={p.data.approvalStatus} /> : "—",
      },
      { field: "createdAt", headerName: "Created", width: 120 },
      {
        headerName: "Actions",
        colId: "actions",
        pinned: "right",
        width: 155,
        sortable: false,
        filter: false,
        resizable: false,
        cellRenderer: (p: { data?: Row }) => {
          const row = p.data;
          if (!row) return null;

          const actionButton = (
            label: string,
            IconComponent: React.ElementType,
            onClick: () => void,
            variant: ButtonVariant,
          ) => (
            <Button
              type="button"
              small
              iconOnly
              variant={variant}
              aria-label={label}
              title={label}
              disabled={busy}
              onClick={onClick}
            >
              <IconComponent size={16} strokeWidth={1.8} />
            </Button>
          );

          return (
            <div className="flex h-full items-center gap-1">
              {actionButton(
                "View",
                Eye,
                () => navigate(`/procurement/purchase-receipts/${row.id}`),
                "default",
              )}
              {permissions.includes(`${base}:edit`) &&
                row.status === "DRAFT" &&
                row.approvalStatus !== "PENDING" &&
                actionButton(
                  "Edit",
                  Pencil,
                  () => navigate(`/procurement/purchase-receipts/edit/${row.id}`),
                  "default",
                )}
              {permissions.includes(`${base}:delete`) &&
                row.status === "DRAFT" &&
                actionButton(
                  "Delete",
                  Trash2,
                  () => setPendingDelete(row),
                  "reject",
                )}
            </div>
          );
        },
      },
    ],
    [navigate, permissions, busy],
  );

  return (
    <div className="hz-root space-y-4">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            { label: "Purchase Receipts" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Purchase Receipts</h1>
      </div>

      {fetcher.data && (
        <p
          className={`rounded border bg-white p-2 text-sm ${
            fetcher.data.success ? "text-green-700" : "text-red-700"
          }`}
        >
          {fetcher.data.message}
        </p>
      )}

      <div className="flex flex-wrap gap-2 rounded-lg border border-[#d5dce3] bg-white p-2.5">
        <Select
          className={`${compact} !w-44`}
          value={statusFilter}
          onChange={(e: { target: { value: string } }) => setStatusFilter(e.target.value)}
        >
          <option value="">All Status</option>
          <option value="DRAFT">DRAFT</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="POSTED">POSTED</option>
          <option value="CANCELLED">CANCELLED</option>
        </Select>
        <Select
          className={`${compact} !w-56`}
          value={vendorFilter}
          onChange={(e: { target: { value: string } }) => setVendorFilter(e.target.value)}
        >
          <option value="">All Vendors</option>
          {vendors.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        <Input
          type="date"
          className={`${compact} !w-44`}
          value={dateFrom}
          onChange={(e: { target: { value: string } }) => setDateFrom(e.target.value)}
        />
      </div>

      <PrGrid<Row>
        gridRef={gridRef}
        title={`Purchase Receipts (${filteredRows.length})`}
        actions={
          <>
            <Input
              className={`${compact} !w-52`}
              placeholder="Search..."
              aria-label="Search"
              value={search}
              onChange={(e: { target: { value: string } }) => setSearch(e.target.value)}
            />
            {permissions.includes(`${base}:create`) && (
              <button
                type="button"
                className="fiori-grid-action-btn font-semibold"
                onClick={() => navigate("/procurement/purchase-receipts/new")}
              >
                + Create
              </button>
            )}
            <button
              type="button"
              className="fiori-grid-action-btn"
              onClick={() => {
                setStatusFilter("");
                setVendorFilter("");
                setDateFrom("");
                setSearch("");
                gridRef.current?.api.setFilterModel(null);
              }}
            >
              Reset
            </button>
          </>
        }
        rowData={filteredRows}
        columnDefs={cols}
        getRowId={(p) => p.data?.id}
        defaultColDef={{ filter: true, floatingFilter: true }}
        quickFilterText={search}
        pagination
        paginationPageSize={10}
        paginationPageSizeSelector={[10, 20, 50]}
        overlayNoRowsTemplate="No purchase receipts found."
      />

      <Dialog
        open={pendingDelete !== null}
        title="Delete Draft Receipt"
        confirmLabel="Delete"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            fetcher.submit({ intent: "delete", id: pendingDelete.id }, { method: "post" });
          }
          setPendingDelete(null);
        }}
      >
        {pendingDelete && (
          <p className="text-sm">
            Hapus draft receipt <b>{pendingDelete.receiptNumber}</b>?
          </p>
        )}
      </Dialog>
    </div>
  );
}
