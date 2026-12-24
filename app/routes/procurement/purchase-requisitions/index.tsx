import { useMemo, useRef, useState } from "react";
import { useLoaderData, useNavigate, useFetcher } from "react-router";
import type { ColDef } from "ag-grid-community";
import type { AgGridReact } from "ag-grid-react";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { requirePermission } from "~/.server/session";
import {
  listPurchaseRequisitions,
  submitPurchaseRequisition,
} from "./purchase-requisition.server";
import {
  compact,
  money,
  PrGrid,
  StatusBadge,
} from "../purchase-requests/components/PrUi";
import { Eye, Pencil, Send, Ban, Trash2 } from "lucide-react";
import type { ButtonVariant } from "~/components/horizon-ui-kit/components/Button";


const base = "procurement.purchase_requisitions";

export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId)
    throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  return {
    rows: await listPurchaseRequisitions(user.companyId),
    permissions: user.permissions,
  };
}

export async function action({ request }: { request: Request }) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const id = String(form.get("id") ?? "");
  if (intent !== "submit" || !id)
    return { success: false, message: "Action tidak valid." };
  const user = await requirePermission(request, `${base}:submit`);
  if (!user.companyId)
    throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  try {
    const result = await submitPurchaseRequisition(user.companyId, user.id, id);
    return { success: true, message: result.message };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Submit gagal.",
    };
  }
}

type Row = Awaited<ReturnType<typeof listPurchaseRequisitions>>[number];
const dateFilter: ColDef<Row> = {
  filter: "agDateColumnFilter",
  filterParams: {
    comparator: (filterDate: Date, value: string | null) => {
      if (!value) return -1;
      return Math.sign(
        new Date(`${value.slice(0, 10)}T00:00:00`).getTime() -
          filterDate.getTime(),
      );
    },
  },
};

export default function PurchaseRequisitionListRoute() {
  const { rows, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const gridRef = useRef<AgGridReact<Row>>(null);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<Row | null>(null);
  const busy = fetcher.state !== "idle";
  const cols = useMemo<ColDef<Row>[]>(
    () => [
      {
        field: "requisitionNumber",
        headerName: "Requisition Number",
        pinned: "left",
        width: 190,
        cellRenderer: (p: { data?: Row }) =>
          p.data && (
            <button
              type="button"
              className="fiori-link font-semibold"
              onClick={() =>
                navigate(`/procurement/purchase-requisitions/${p.data?.id}`)
              }
            >
              {p.data?.requisitionNumber}
            </button>
          ),
      },
      {
        field: "requisitionDate",
        headerName: "Requisition Date",
        width: 155,
        ...dateFilter,
      },
      {
        field: "requiredDate",
        headerName: "Required Date",
        width: 145,
        ...dateFilter,
      },
      { field: "branch", headerName: "Branch", width: 160 },
      { field: "costCenter", headerName: "Cost Center", width: 160 },
      {
        field: "totalLines",
        headerName: "Lines",
        width: 90,
        type: "rightAligned",
        filter: "agNumberColumnFilter",
      },
      {
        field: "estimatedAmount",
        headerName: "Estimated Amount",
        width: 190,
        type: "rightAligned",
        valueFormatter: (p) => money(p.value),
        filter: "agNumberColumnFilter",
        valueGetter: (p) => Number(p.data?.estimatedAmount ?? 0),
      },
      {
        field: "status",
        headerName: "Status",
        width: 155,
        cellRenderer: (p: { data?: Row }) =>
          p.data && <StatusBadge status={p.data?.status} />,
      },
      {
        field: "approvalStatus",
        headerName: "Approval Cycle",
        width: 150,
        cellRenderer: (p: { data?: Row }) =>
          p.data?.approvalStatus ? (
            <StatusBadge status={p.data?.approvalStatus} />
          ) : (
            "—"
          ),
      },
      { field: "createdAt", headerName: "Created", width: 130, ...dateFilter },
     {
  headerName: "Actions",
  colId: "actions",
  pinned: "right",
  width: 150,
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
          () => navigate(`/procurement/purchase-requisitions/${row.id}`),
          "default",
        )}

        {permissions.includes(`${base}:submit`) &&
          ["DRAFT", "REJECTED"].includes(row.status) &&
          actionButton(
            "Submit",
            Send,
            () => setPending(row),
            "accept",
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
            { label: "Purchase Requisitions" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Purchase Requisitions</h1>
        <p className="mt-1 text-sm text-[#556b82]">
          Create requisitions independently or consolidate approved demand from
          Purchase Requests.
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
        title={`Purchase Requisitions (${rows.length})`}
        actions={
          <>
            {/* <Input
              className={`${compact} !w-56`}
              placeholder="Search..."
              aria-label="Search"
              value={search}
              onChange={(e: { target: { value: string } }) =>
                setSearch(e.target.value)
              }
            /> */}
            {permissions.includes(`${base}:create`) && (
              <button
                type="button"
                className="fiori-grid-action-btn font-semibold"
                onClick={() =>
                  navigate("/procurement/purchase-requisitions/new")
                }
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
        getRowId={(p) => p.data?.id}
        defaultColDef={{ filter: true, floatingFilter: true }}
        quickFilterText={search}
        pagination
        paginationPageSize={10}
        paginationPageSizeSelector={[10, 20, 50]}
        overlayNoRowsTemplate="No purchase requisitions found."
      />
      <Dialog
        open={pending !== null}
        title="Submit Purchase Requisition"
        confirmLabel="Submit"
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending)
            fetcher.submit(
              { intent: "submit", id: pending.id },
              { method: "post" },
            );
          setPending(null);
        }}
      >
        {pending && (
          <p className="text-sm">
            Submit <b>{pending.requisitionNumber}</b> for approval?
          </p>
        )}
      </Dialog>
    </div>
  );
}
