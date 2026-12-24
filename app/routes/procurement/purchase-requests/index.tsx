import { useLoaderData, useNavigate, useFetcher } from "react-router";
import { useMemo, useState, useRef } from "react";
import type { ColDef } from "ag-grid-community";
import type { AgGridReact } from "ag-grid-react";
import { Breadcrumb, Button, Icon } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { requirePermission } from "~/.server/session";
import {
  cancelPurchaseRequest,
  deletePurchaseRequest,
  listPurchaseRequests,
  submitPurchaseRequest,
} from "./purchase-request.server";
import { compact, money, PrGrid, StatusBadge } from "./components/PrUi";
import { Eye, Pencil, Send, Ban, Trash2 } from "lucide-react";
import type { ButtonVariant } from "~/components/horizon-ui-kit/components/Button";

const base = "procurement.purchase_requests";

export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId)
    throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const rows = await listPurchaseRequests(user.companyId);

  return { rows, permissions: user.permissions };
}

export async function action({ request }: { request: Request }) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const id = String(form.get("id") ?? "");
  const permission =
    intent === "submit"
      ? `${base}:submit`
      : intent === "cancel"
        ? `${base}:cancel`
        : `${base}:delete`;
  const user = await requirePermission(request, permission);
  if (!user.companyId)
    throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  try {
    if (!id) return { success: false, message: "Document ID tidak valid." };
    if (intent === "submit") {
      const result = await submitPurchaseRequest(user.companyId, user.id, id);
      return { success: true, message: result.message };
    }
    if (intent === "cancel")
      await cancelPurchaseRequest(user.companyId, user.id, id);
    else if (intent === "delete")
      await deletePurchaseRequest(user.companyId, id);
    else return { success: false, message: "Action tidak dikenal." };
    return {
      success: true,
      message:
        intent === "cancel"
          ? "Purchase Request dibatalkan."
          : "Draft Purchase Request dihapus.",
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Operasi gagal.",
    };
  }
}

type Row = Awaited<ReturnType<typeof listPurchaseRequests>>[number];

const defaultColDef: ColDef<Row> = { filter: true, floatingFilter: true };

const dateFilter: ColDef<Row> = {
  filter: "agDateColumnFilter",
  filterParams: {
    comparator: (filterDate: Date, value: string | null) => {
      if (!value) return -1;
      const time = new Date(`${value.slice(0, 10)}T00:00:00`).getTime();
      return Math.sign(time - filterDate.getTime());
    },
  },
};

export default function PurchaseRequestListRoute() {
  const { rows, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const gridRef = useRef<AgGridReact<Row>>(null);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<{
    intent: string;
    id: string;
    number: string;
  } | null>(null);
  const busy = fetcher.state !== "idle";

  const cols = useMemo<ColDef<Row>[]>(() => {
    const can = (a: string) => permissions.includes(`${base}:${a}`);
    const view = (id: string) =>
      navigate(`/procurement/purchase-requests/${id}`);

    return [
      {
        field: "requestNumber",
        headerName: "Request Number",
        pinned: "left",
        width: 180,
        cellRenderer: (p: { data?: Row }) =>
          p.data && (
            <button
              type="button"
              className="fiori-link font-semibold"
              onClick={() => view(p.data!.id)}
            >
              {p.data.requestNumber}
            </button>
          ),
      },
      {
        field: "requestDate",
        headerName: "Request Date",
        width: 200,
        ...dateFilter,
      },
      {
        field: "requiredDate",
        headerName: "Required Date",
        width: 200,
        ...dateFilter,
      },
      { field: "requester", headerName: "Requester", flex: 1, minWidth: 180 },
      { field: "branch", headerName: "Branch", width: 160 },
      { field: "costCenter", headerName: "Cost Center", width: 160 },
      { field: "department", headerName: "Department", width: 170 },
      { field: "currencyCode", headerName: "Currency", width: 110 },
      {
        field: "totalItems",
        headerName: "Items",
        width: 100,
        type: "rightAligned",
        filter: "agNumberColumnFilter",
      },
      {
        headerName: "Estimated Total Cost",
        colId: "estimatedAmount",
        width: 210,
        type: "rightAligned",
        filter: "agNumberColumnFilter",
        valueGetter: (p) => Number(p.data?.estimatedAmount ?? 0),
        valueFormatter: (p) =>
          new Intl.NumberFormat("id-ID", {
            style: p.data?.currencyCode ? "currency" : "decimal",
            currency: p.data?.currencyCode ?? "IDR",
            minimumFractionDigits: p.data?.currencyDecimalPlaces ?? 2,
            maximumFractionDigits: p.data?.currencyDecimalPlaces ?? 2,
          }).format(Number(p.value) || 0),
      },
      {
        field: "status",
        headerName: "Approval",
        width: 140,
        cellRenderer: (p: { data?: Row }) =>
          p.data && <StatusBadge status={p.data.status} />,
      },
      {
        field: "fulfillment",
        headerName: "Fulfillment",
        width: 190,
        cellRenderer: (p: { data?: Row }) =>
          p.data && <StatusBadge status={p.data.fulfillment} />,
      },
      { field: "createdAt", headerName: "Created", width: 140, ...dateFilter },

      {
        headerName: "Actions",
        colId: "actions",
        pinned: "right",
        width: 230,
        sortable: false,
        filter: false,
        resizable: false,
        cellRenderer: (p: { data?: Row }) => {
          const row = p.data;
          if (!row) return null;

          const open = ["DRAFT", "REJECTED"].includes(row.status);
          const draft = row.status === "DRAFT";

          const ask = (intent: string) =>
            setPending({
              intent,
              id: row.id,
              number: row.requestNumber,
            });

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
              {actionButton("View", Eye, () => view(row.id), "default")}

              {can("update") &&
                open &&
                actionButton("Edit", Pencil, () =>
                  navigate(`/procurement/purchase-requests/${row.id}/edit`),"emph"
                )}

              {can("submit") &&
                open &&
                actionButton("Submit", Send, () => ask("submit"), "accept")}

              {can("cancel") &&
                (draft ||
                  (row.status === "APPROVED" && row.fulfillment === "OPEN")) &&
                actionButton("Cancel", Ban, () => ask("cancel"), "attn")}

              {can("delete") &&
                draft &&
                actionButton("Delete", Trash2, () => ask("delete"), "reject")}
            </div>
          );
        },
      },
    ];
  }, [permissions, navigate, busy]);

  return (
    <div className="hz-root space-y-4">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            { label: "Purchase Requests" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Purchase Requests</h1>
        <p className="mt-1 text-sm text-[#556b82]">
          Internal demand requests before requisition and sourcing.
        </p>
      </div>

      {fetcher.data && (
        <p
          className={`rounded border bg-white p-2 text-sm ${fetcher.data.success ? "text-green-700" : "text-red-700"}`}
        >
          {fetcher.data.message}
        </p>
      )}

      <PrGrid<Row>
        gridRef={gridRef}
        title={`Purchase Requests (${rows.length})`}
        actions={
          <>
            {/* <Input className={`${compact} !w-56`} placeholder="Search..." aria-label="Search"
            value={search} onChange={(e: { target: { value: string } }) => setSearch(e.target.value)} /> */}
            {permissions.includes(`${base}:create`) && (
              // <Button small variant="emph" onClick={() => navigate("/procurement/purchase-requests/new")}>+ Create</Button>
              <button
                type="button"
                className="fiori-grid-action-btn"
                onClick={() => navigate("/procurement/purchase-requests/new")}
              >
                + Create
              </button>
            )}
            <button
              type="button"
              className="fiori-grid-action-btn"
              onClick={() => navigate(".", { replace: true })}
            >
              Refresh
            </button>
            <button
              type="button"
              className="fiori-grid-action-btn"
              onClick={() => gridRef.current?.api.setFilterModel(null)}
            >
              Clear Filters
            </button>
            <button
              type="button"
              className="fiori-grid-action-btn"
              onClick={() => gridRef.current?.api.exportDataAsExcel()}
            >
              Export
            </button>
          </>
        }
        rowData={rows}
        columnDefs={cols}
        getRowId={(p) => p.data.id}
        defaultColDef={defaultColDef}
        quickFilterText={search}
        pagination
        paginationPageSize={10}
        paginationPageSizeSelector={[10, 20, 50]}
        overlayNoRowsTemplate="No purchase requests found."
      />

      <Dialog
        open={pending !== null}
        title="Confirm Purchase Request Action"
        confirmLabel="Confirm"
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending)
            fetcher.submit(
              { intent: pending.intent, id: pending.id },
              { method: "post" },
            );
          setPending(null);
        }}
      >
        {pending && (
          <p className="text-sm">
            Confirm <b>{pending.intent}</b> for <b>{pending.number}</b>?
          </p>
        )}
      </Dialog>
    </div>
  );
}
