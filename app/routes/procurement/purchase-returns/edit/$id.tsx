import { redirect, useActionData, useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { requirePermission } from "~/.server/session";
import {
  loadPurchaseReceiptReturnableLines,
  loadPurchaseReturn,
  loadPurchaseReturnOptions,
  PurchaseRequestError,
  updatePurchaseReturn,
} from "../purchase-return.server";
import { parsePurchaseReturnForm } from "../purchase-return.schema";
import { PurchaseReturnForm } from "../components/PurchaseReturnForm";

const base = "procurement.purchase_returns";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const id = params.id;
  if (!id) return redirect("/procurement/purchase-returns");

  const user = await requirePermission(request, `${base}:edit`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const record = await loadPurchaseReturn(user.companyId, id);
  if (!record) throw new Response("Purchase Return tidak ditemukan.", { status: 404 });

  const receiptIds = [...new Set(record.lines.map((l) => l.purchaseReceiptLineId))];
  const options = await loadPurchaseReturnOptions(user.companyId);
  const availableLines = receiptIds.length
    ? await loadPurchaseReceiptReturnableLines(user.companyId, record.lines[0].receiptNumber === "—" ? "" : "", id).catch(() => [])
    : [];

  return { options, record, availableLines };
}

export async function action({ request, params }: ActionFunctionArgs) {
  const id = params.id;
  if (!id) return redirect("/procurement/purchase-returns");

  const user = await requirePermission(request, `${base}:edit`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const parsed = parsePurchaseReturnForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };

  try {
    await updatePurchaseReturn(user.companyId, id, parsed.data);
    return redirect(`/procurement/purchase-returns/${id}`);
  } catch (error) {
    return {
      success: false,
      message: error instanceof PurchaseRequestError ? error.message : "Gagal memperbarui return.",
    };
  }
}

export default function EditPurchaseReturnRoute() {
  const { options, record, availableLines } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            { label: "Purchase Returns", to: "/procurement/purchase-returns" },
            { label: "Edit" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Edit Purchase Return</h1>
      </div>
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionData.message}</div>
      )}
      <PurchaseReturnForm
        key={record.id}
        options={options}
        initialAvailableLines={availableLines}
        initial={{
          id: record.id,
          returnNumber: record.returnNumber,
          status: record.status,
          vendorId: record.vendorId,
          purchaseOrderId: record.purchaseOrderId,
          returnDate: record.returnDate,
          reason: record.reason,
          description: record.description,
          lines: record.lines.map((l) => ({
            ...l,
            _key: l.id,
            purchaseReceiptId: "",
            purchaseOrderId: record.purchaseOrderId,
            orderNumber: record.orderNumber,
            vendorId: record.vendorId,
            reservedReturn: "0",
            availableReturn: l.quantity,
          })),
        }}
        submitLabel="Save Changes"
      />
    </div>
  );
}