import { useLoaderData, useNavigate, useFetcher } from "react-router";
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
const money = (value: string) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

export default function PurchaseRequestDetailRoute() {
  const { record, permissions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<{ message?: string }>();
  const [intent, setIntent] = useState<string | null>(null);
  const can = (a: string) => permissions.includes(`${base}:${a}`);
  const open = ["DRAFT", "REJECTED"].includes(record.status);
  const total = record.lines.reduce((s, l) => s + Number(l.estimatedAmount), 0);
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
            {can("cancel") && record.status === "DRAFT" && (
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
            {ro("Description", record.description)}
          </>,
          <>
            {ro("Est. Ext. Cost", money(String(total)))}
            {ro("Total Items", String(record.lines.length))}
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
                { field: "uom", headerName: "UOM" },
                { field: "quantity", headerName: "Requested Qty." },
                { field: "allocatedQuantity", headerName: "Allocated" },
                { field: "remainingQuantity", headerName: "Remaining" },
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
