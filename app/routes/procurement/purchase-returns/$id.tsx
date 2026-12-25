import { useFetcher, useLoaderData, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Breadcrumb, Button } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { compact, Field, money, PrGrid, PrScreen, StatusBadge } from "~/components/PrUi";
import { requirePermission } from "~/.server/session";
import {
  cancelPurchaseReturn,
  confirmPurchaseReturn,
  deletePurchaseReturnDraft,
  loadPurchaseReturn,
  postPurchaseReturn,
} from "./purchase-return.server";

const base = "procurement.purchase_returns";

const tabs = [
  { id: "details", label: "Details" },
  { id: "inventory", label: "Inventory Issues" },
  { id: "audit", label: "Audit Information" },
];

export async function loader({ request, params }: { request: Request; params: { id?: string } }) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId || !params.id) throw new Response("Invalid request.", { status: 400 });
  const record = await loadPurchaseReturn(user.companyId, params.id);
  if (!record) throw new Response("Purchase Return tidak ditemukan.", { status: 404 });
  return { record, permissions: user.permissions };
}

export async function action({ request, params }: { request: Request; params: { id?: string } }) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (!params.id) throw new Response("Invalid request.", { status: 400 });

  const permMap: Record<string, string> = {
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
    if (intent === "confirm") {
      await confirmPurchaseReturn(user.companyId, params.id);
      return { success: true, message: "Purchase Return dikonfirmasi." };
    }
    if (intent === "post") {
      await postPurchaseReturn(user.companyId, user.id, params.id);
      return { success: true, message: "Purchase Return berhasil di-post." };
    }
    if (intent === "cancel") {
      await cancelPurchaseReturn(user.companyId, params.id);
      return { success: true, message: "Purchase Return dibatalkan." };
    }
    if (intent === "delete") {
      await deletePurchaseReturnDraft(user.companyId, params.id);
      return { success: true, message: "Draft Purchase Return dihapus." };
    }
    return { success: false, message: "Action tidak dikenal." };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Operasi gagal." };
  }
}

type Line = NonNullable<Awaited<ReturnType<typeof loadPurchaseReturn>>>["lines"][number];
type IssueRow = NonNullable<Awaited<ReturnType<typeof loadPurchaseReturn>>>["inventoryIssues"][number];

const fmtDateTime = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString("id-ID") : "—");

export default function PurchaseReturnDetailRoute() {
  const { record, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const busy = fetcher.state !== "idle";
  const can = (name: string) => permissions.includes(`${base}:${name}`);

  const ro = (label: string, value: string | null | undefined) => (
    <Field label={label}>
      <Input className={compact} readOnly value={value || "—"} />
    </Field>
  );

  const lineCols: ColDef<Line>[] = [
    { field: "lineNumber", headerName: "Line", width: 65 },
    { field: "receiptNumber", headerName: "Receipt #", width: 135 },
    { field: "inventoryItem", headerName: "Item", width: 200 },
    { field: "description", headerName: "Description", flex: 1, minWidth: 190 },
    { field: "uomCode", headerName: "UOM", width: 80 },
    { field: "acceptedQuantity", headerName: "Accepted", width: 110, type: "rightAligned" },
    { field: "quantity", headerName: "Return Qty", width: 115, type: "rightAligned" },
    { field: "branchName", headerName: "Branch", width: 135 },
    { field: "warehouseName", headerName: "Warehouse", width: 150 },
    { field: "unitCost", headerName: "Unit Cost", width: 125, type: "rightAligned", valueFormatter: (p) => money(p.value) },
    { field: "taxAmount", headerName: "Tax", width: 115, type: "rightAligned", valueFormatter: (p) => money(p.value) },
    { field: "lineTotal", headerName: "Total", width: 135, type: "rightAligned", valueFormatter: (p) => money(p.value) },
  ];

  const issueCols: ColDef<IssueRow>[] = [
    { field: "issueNumber", headerName: "Issue Number", flex: 1 },
    { field: "warehouseId", headerName: "Warehouse ID", width: 260 },
    { field: "status", headerName: "Status", width: 140, cellRenderer: (p: { value?: string }) => p.value && <StatusBadge status={p.value} /> },
  ];

  return (
    <div className="hz-root space-y-4">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Procurement" },
          { label: "Purchase Returns", to: "/procurement/purchase-returns" },
          { label: record.returnNumber },
        ]}
      />

      {fetcher.data?.message && (
        <p role="alert" className={`rounded border p-2 text-sm ${fetcher.data.success ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {fetcher.data.message}
        </p>
      )}

      <PrScreen
        title={record.returnNumber}
        status={record.status}
        tabs={tabs}
        toolbar={
          <>
            <Button small onClick={() => navigate("/procurement/purchase-returns")}>Back</Button>
            {can("edit") && record.status === "DRAFT" && (
              <Button small onClick={() => navigate(`/procurement/purchase-returns/edit/${record.id}`)}>Edit</Button>
            )}
            {can("confirm") && record.status === "DRAFT" && (
              <Button small variant="emph" disabled={busy} onClick={() => fetcher.submit({ intent: "confirm" }, { method: "post" })}>
                Confirm
              </Button>
            )}
            {can("post") && record.status === "CONFIRMED" && (
              <Button small variant="emph" disabled={busy} onClick={() => fetcher.submit({ intent: "post" }, { method: "post" })}>
                Post
              </Button>
            )}
            {can("cancel") && (record.status === "DRAFT" || record.status === "CONFIRMED") && (
              <Button small variant="reject" disabled={busy} onClick={() => fetcher.submit({ intent: "cancel" }, { method: "post" })}>
                Cancel
              </Button>
            )}
          </>
        }
        columns={[
          <>
            {ro("Return Number", record.returnNumber)}
            {ro("Return Date", record.returnDate)}
            {ro("Vendor", `${record.vendorCode} - ${record.vendorName}`)}
            {ro("Purchase Order", record.orderNumber)}
          </>,
          <>
            {ro("Reason", record.reason)}
            {ro("Description", record.description)}
          </>,
          <>
            {ro("Total Lines", String(record.summary.totalLines))}
            {ro("Total Return Qty", record.summary.totalQuantity)}
            {ro("Subtotal", money(record.summary.subtotal))}
            {ro("Tax", money(record.summary.taxTotal))}
            {ro("Grand Total", money(record.summary.grandTotal))}
          </>,
        ]}
        panels={{
          details: <PrGrid<Line> title={`Return Lines (${record.lines.length})`} rowData={record.lines} columnDefs={lineCols} getRowId={(p) => p.data.id} />,
          inventory: <PrGrid<IssueRow> title={`Inventory Issues (${record.inventoryIssues.length})`} rowData={record.inventoryIssues} columnDefs={issueCols} getRowId={(p) => p.data.id} />,
          audit: (
            <div className="grid max-w-2xl gap-3 md:grid-cols-2">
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