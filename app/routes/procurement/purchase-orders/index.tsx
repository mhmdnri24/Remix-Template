import { useMemo, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import type { AgGridReact } from "ag-grid-react";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input, Select } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { requirePermission } from "~/.server/session";
import {
  deletePurchaseOrderDraft,
  listPurchaseOrders,
  submitPurchaseOrder,
} from "./purchase-order.server";
import { compact, money, PrGrid, StatusBadge } from "~/components/PrUi";
import { Eye, Pencil, Send, Ban, Trash2 } from "lucide-react";
import type { ButtonVariant } from "~/components/horizon-ui-kit/components/Button";


const base = "procurement.purchase_orders";

export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  return {
    rows: await listPurchaseOrders(user.companyId),
    permissions: user.permissions,
  };
}

export async function action({ request }: { request: Request }) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const id = String(form.get("id") ?? "");
  if (!id) return { success: false, message: "ID tidak valid." };

  const perm = intent === "delete" ? `${base}:delete` : `${base}:submit`;
  const user = await requirePermission(request, perm);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  try {
    if (intent === "submit") {
      const res = await submitPurchaseOrder(user.companyId, user.id, id);
      return { success: true, message: res.message };
    }
    if (intent === "delete") {
      await deletePurchaseOrderDraft(user.companyId, id);
      return { success: true, message: "Draft Purchase Order dihapus." };
    }
    return { success: false, message: "Action tidak dikenal." };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Operasi gagal.",
    };
  }
}

type Row = Awaited<ReturnType<typeof listPurchaseOrders>>[number];

export default function PurchaseOrderListRoute() {
  const { rows, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const gridRef = useRef<AgGridReact<Row>>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [vendorFilter, setVendorFilter] = useState("");
  const [pending, setPending] = useState<{ intent: "submit" | "delete"; row: Row } | null>(null);
  const busy = fetcher.state !== "idle";

  const vendors = useMemo(
    () => [...new Map(rows.map((r) => [r.vendorId, r.vendorName])).entries()],
    [rows],
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((r) => {
        if (statusFilter && r.status !== statusFilter) return false;
        if (sourceFilter && r.sourceType !== sourceFilter) return false;
        if (vendorFilter && r.vendorId !== vendorFilter) return false;
        return true;
      }),
    [rows, statusFilter, sourceFilter, vendorFilter],
  );

  const cols = useMemo<ColDef<Row>[]>(
    () => [
      {
        field: "orderNumber",
        headerName: "PO Number",
        pinned: "left",
        width: 170,
        cellRenderer: (p: { data?: Row }) =>
          p.data && (
            <button
              type="button"
              className="fiori-link font-semibold"
              onClick={() => navigate(`/procurement/purchase-orders/${p.data?.id}`)}
            >
              {p.data.orderNumber}
            </button>
          ),
      },
      { field: "orderDate", headerName: "Order Date", width: 130 },
      { field: "expectedDate", headerName: "Expected", width: 130 },
      { field: "vendorName", headerName: "Vendor", flex: 1, minWidth: 190 },
      { field: "sourceType", headerName: "Source", width: 145 },
      { field: "buyerName", headerName: "Buyer", width: 160 },
      { field: "currencyCode", headerName: "Curr.", width: 85 },
      {
        field: "grandTotal",
        headerName: "Grand Total",
        width: 170,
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
      { field: "createdAt", headerName: "Created", width: 120 },
     {
  headerName: "Actions",
  colId: "actions",
  pinned: "right",
  width: 185,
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
          () => navigate(`/procurement/purchase-orders/${row.id}`),
          "default",
        )}

        {permissions.includes(`${base}:submit`) &&
          ["DRAFT", "REJECTED"].includes(row.status) &&
          actionButton(
            "Submit",
            Send,
            () => setPending({ intent: "submit", row }),
            "accept",
          )}

        {permissions.includes(`${base}:delete`) &&
          row.status === "DRAFT" &&
          actionButton(
            "Delete",
            Trash2,
            () => setPending({ intent: "delete", row }),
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
            { label: "Purchase Orders" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Purchase Orders</h1>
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
          <option value="PENDING_APPROVAL">PENDING APPROVAL</option>
          <option value="APPROVED">APPROVED</option>
          <option value="PARTIALLY_RECEIVED">PARTIALLY RECEIVED</option>
          <option value="RECEIVED">RECEIVED</option>
          <option value="CLOSED">CLOSED</option>
          <option value="CANCELLED">CANCELLED</option>
        </Select>
        <Select
          className={`${compact} !w-44`}
          value={sourceFilter}
          onChange={(e: { target: { value: string } }) => setSourceFilter(e.target.value)}
        >
          <option value="">All Sources</option>
          <option value="STANDALONE">STANDALONE</option>
          <option value="AWARD">AWARD</option>
          <option value="DIRECT_PURCHASE">DIRECT PURCHASE</option>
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
      </div>

      <PrGrid<Row>
        gridRef={gridRef}
        title={`Purchase Orders (${filteredRows.length})`}
        actions={
          <>
            {/* <Input
              className={`${compact} !w-52`}
              placeholder="Search..."
              aria-label="Search"
              value={search}
              onChange={(e: { target: { value: string } }) => setSearch(e.target.value)}
            /> */}
            {permissions.includes(`${base}:create`) && (
              <button
                type="button"
                className="fiori-grid-action-btn font-semibold"
                onClick={() => navigate("/procurement/purchase-orders/new")}
              >
                + Create
              </button>
            )}
            <button
              type="button"
              className="fiori-grid-action-btn"
              onClick={() => {
                setStatusFilter("");
                setSourceFilter("");
                setVendorFilter("");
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
        overlayNoRowsTemplate="No purchase orders found."
      />

      <Dialog
        open={pending !== null}
        title={pending?.intent === "delete" ? "Delete Draft PO" : "Submit Purchase Order"}
        confirmLabel={pending?.intent === "delete" ? "Delete" : "Submit"}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) {
            fetcher.submit(
              { intent: pending.intent, id: pending.row.id },
              { method: "post" },
            );
          }
          setPending(null);
        }}
      >
        {pending && (
          <p className="text-sm">
            {pending.intent === "delete" ? "Hapus draft" : "Submit"}{" "}
            <b>{pending.row.orderNumber}</b>?
          </p>
        )}
      </Dialog>
    </div>
  );
}