import { useLoaderData, useNavigate, useFetcher } from "react-router";
import { cancelRemaining, cancelRequisition, createRequisitionFromRequestLines } from "../../../.server/procurement/allocation.server";
import { AllocationActions } from "./components/AllocationActions";
import { useState } from "react";
import {
  Badge,
  Breadcrumb,
  Button,
  Panel,
  Tabs,
} from "~/components/horizon-ui-kit";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { requirePermission } from "~/.server/session";
import {
  getPurchaseRequest,
  PurchaseRequestError,
  syncPurchaseRequestApprovalOutcome,
} from "./purchase-request.server";

import { Input } from "~/components/horizon-ui-kit/components/Field";
import {
  compact,
  Field,
  PrGrid,
  PrScreen,
  StatusBadge,
} from "./components/PrUi";

const base = "procurement.purchase_requests";
export async function loader({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}) {
  const user = await requirePermission(request, `${base}:view`);
  if (!user.companyId || !params.id)
    throw new Response("Invalid request.", { status: 400 });
  await syncPurchaseRequestApprovalOutcome(user.companyId, params.id);
  const record = await getPurchaseRequest(user.companyId, params.id);
  if (!record)
    throw new Response("Purchase Request tidak ditemukan.", { status: 404 });
  return { record, permissions: user.permissions };
}
const ACTION_PERMISSION: Record<string, string> = {
  allocate: "procurement.purchase_requisitions:create",
  cancelRequisition: "procurement.purchase_requisitions:cancel",
  cancelRemaining: `${base}:cancel`,
};

export async function action({ request, params }: { request: Request; params: { id?: string } }) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (!Object.hasOwn(ACTION_PERMISSION, intent) || !params.id)
    throw new Response("Invalid request.", { status: 400 });
  const user = await requirePermission(request, [`${base}:view`, ACTION_PERMISSION[intent]!]);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  try {
    const record = await getPurchaseRequest(user.companyId, params.id);
    if (!record) throw new Response("Purchase Request tidak ditemukan.", { status: 404 });
    // Line dan requisition harus milik PR pada URL ini.
    const ownLine = (id: string) => record.lines.some((l) => l.id === id);
    const reason = String(form.get("reason") ?? "");
    if (intent === "allocate") {
      const input = JSON.parse(String(form.get("allocations") ?? "[]")) as { requestLineId: string; quantity: string }[];
      if (!Array.isArray(input) || !input.every((a) => ownLine(a.requestLineId) && typeof a.quantity === "string"))
        return { success: false, message: "Data alokasi tidak valid." };
      const created = await createRequisitionFromRequestLines(user.companyId, input);
      return { success: true, message: `Draft ${created.requisitionNumber} dibuat.` };
    }
    if (intent === "cancelRequisition") {
      const id = String(form.get("requisitionId"));
      if (!record.allocations.some((a) => a.requisitionId === id))
        return { success: false, message: "Requisition tidak terkait dengan PR ini." };
      await cancelRequisition(user.companyId, user.id, id, reason);
      return { success: true, message: "Requisition dibatalkan dan alokasi dikembalikan." };
    }
    const lineId = String(form.get("requestLineId"));
    if (!ownLine(lineId)) return { success: false, message: "Line tidak valid." };
    await cancelRemaining(user.companyId, user.id, lineId, reason);
    return { success: true, message: "Sisa kebutuhan line dibatalkan." };
  } catch (error) {
    if (error instanceof Response) throw error;
    if (!(error instanceof PurchaseRequestError)) console.error(error);
    return { success: false, message: error instanceof PurchaseRequestError ? error.message : "Operasi gagal." };
  }
}

const money = (value: string, currencyCode?: string, decimalPlaces = 2) =>
  new Intl.NumberFormat("id-ID", {
    style: currencyCode ? "currency" : "decimal",
    currency: currencyCode ?? "IDR",
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(Number(value) || 0);

export default function PurchaseRequestDetailRoute() {
  const { record, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<{ message?: string }>();
  const [intent, setIntent] = useState<string | null>(null);
  const can = (a: string) => permissions.includes(`${base}:${a}`);
  const open = ["DRAFT", "REJECTED"].includes(record.status);
  const ro = (label: string, value: string | null) => (
    <Field label={label}>
      <Input className={compact} readOnly value={value || "—"} />
    </Field>
  );

  return (
    <div className="hz-root space-y-4">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Procurement" },
          { label: "Purchase Requests", to: "/procurement/purchase-requests" },
          { label: record.requestNumber },
        ]}
      />
      {fetcher.data?.message && (
        <p className="rounded border bg-white p-2 text-sm">
          {fetcher.data.message}
        </p>
      )}
      <PrScreen
        title={record.requestNumber}
        status={record.status}
        toolbar={
          <>
            <Button
              small
              onClick={() => navigate("/procurement/purchase-requests")}
            >
              Back
            </Button>
            {can("update") && open && (
              <Button
                small
                onClick={() =>
                  navigate(`/procurement/purchase-requests/${record.id}/edit`)
                }
              >
                Edit
              </Button>
            )}
            {can("submit") && open && (
              <Button
                small
                variant="emph"
                disabled={fetcher.state !== "idle"}
                onClick={() => setIntent("submit")}
              >
                Submit for Approval
              </Button>
            )}
            {can("cancel") &&
              (record.status === "DRAFT" ||
                (record.status === "APPROVED" && !record.allocations.some((a) => a.active))) && (
              <Button
                small
                variant="reject"
                onClick={() => setIntent("cancel")}
              >
                Cancel Request
              </Button>
            )}
          </>
        }
        columns={[
          <>
            {ro("Ref. Nbr.", record.requestNumber)}
            {ro("Request Date", record.requestDate)}
            {ro("Required Date", record.requiredDate)}
            {ro("Requester", record.requester)}
          </>,
          <>
            {ro("Branch", record.branch)}
            {ro("Cost Center", record.costCenter)}
            {ro("Department", record.department)}
            {ro("Request Class ID", record.requestClassId)}
            {ro("Currency", record.currency ? `${record.currency.currencyCode} - ${record.currency.currencyName}` : "—")}
            {ro("Description", record.description)}
          </>,
          <>
            {ro("Est. Ext. Cost", money(record.estimatedTotalCost, record.currency?.currencyCode, record.currency?.decimalPlaces ?? 2))}
            {ro("Total Items", String(record.lines.length))}
            <Field label="Fulfillment">
              <span><StatusBadge status={record.fulfillment} /></span>
            </Field>
            {ro("Approved By", record.approvedBy)}
            {ro("Approved At", record.approvedAt?.slice(0, 10) ?? null)}
          </>,
        ]}
        panels={{
          details: (
            <PrGrid
              title={`Requested Items (${record.lines.length})`}
              rowData={record.lines}
              columnDefs={[
                {
                  field: "lineNumber",
                  headerName: "#",
                  width: 60,
                  minWidth: 60,
                },
                {
                  field: "inventoryItem",
                  headerName: "Inventory ID",
                  width: 180,
                },
                { field: "description", flex: 1, minWidth: 220 },
                { field: "branch", headerName: "Branch", width: 150 },
                { field: "warehouse", headerName: "Warehouse", width: 160 },
                { field: "uom", headerName: "UOM" },
                { field: "quantity", headerName: "Requested Qty." },
                { field: "allocatedQuantity", headerName: "Allocated" },
                { field: "cancelledQuantity", headerName: "Cancelled" },
                { field: "remainingQuantity", headerName: "Remaining" },
                {
                  field: "fulfillment",
                  headerName: "Fulfillment",
                  width: 190,
                  cellRenderer: (p: { value: string }) => <StatusBadge status={p.value} />,
                },
                { field: "requisitions", headerName: "Requisition", width: 180 },
                {
                  field: "estimatedUnitCost",
                  headerName: "Est. Unit Cost",
                  valueFormatter: (p) => money(p.value ?? 0),
                },
                {
                  field: "estimatedAmount",
                  headerName: "Est. Ext. Cost",
                  valueFormatter: (p) => money(p.value ?? 0),
                },
                { field: "requiredDate", headerName: "Required Date" },
              ]}
            />
          ),
          allocations: (
            <AllocationActions
              lines={record.lines}
              allocations={record.allocations}
              busy={fetcher.state !== "idle"}
              canAllocate={record.status === "APPROVED" && permissions.includes(ACTION_PERMISSION.allocate!)}
              canCancelRequisition={permissions.includes(ACTION_PERMISSION.cancelRequisition!)}
              canCancelLine={record.status === "APPROVED" && can("cancel")}
              submit={(data) => fetcher.submit(data, { method: "post" })}
            />
          ),
          ...(record.approvalCycles.length && {
            approvals: (
              <PrGrid
                title="Approval Cycles"
                rowData={record.approvalCycles}
                columnDefs={[
                  { field: "cycleNumber", headerName: "Cycle" },
                  {
                    field: "submittedAt",
                    headerName: "Submitted",
                    flex: 1,
                    valueFormatter: (p) =>
                      new Date(p.value!).toLocaleString("id-ID"),
                  },
                  {
                    field: "status",
                    cellRenderer: (p: { value: string }) => (
                      <StatusBadge status={p.value} />
                    ),
                  },
                ]}
              />
            ),
          }),
        }}
      />
      <Dialog
        open={intent !== null}
        title="Confirm Action"
        confirmLabel="Confirm"
        onClose={() => setIntent(null)}
        onConfirm={() => {
          if (intent)
            fetcher.submit(
              { intent, id: record.id },
              { method: "post", action: "/procurement/purchase-requests" },
            );
          setIntent(null);
        }}
      >
        Confirm {intent} for {record.requestNumber}?
      </Dialog>
    </div>
  );
}
