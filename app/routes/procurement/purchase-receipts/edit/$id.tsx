import {
  redirect,
  useActionData,
  useLoaderData,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { requirePermission } from "~/.server/session";
import {
  loadPurchaseOrderOpenLines,
  loadPurchaseReceipt,
  loadPurchaseReceiptOptions,
  PurchaseRequestError,
  updatePurchaseReceipt,
} from "../purchase-receipt.server";
import { parsePurchaseReceiptForm } from "../purchase-receipt.schema";
import { PurchaseReceiptForm } from "../components/PurchaseReceiptForm";

const base = "procurement.purchase_receipts";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const id = params.id;
  if (!id) return redirect("/procurement/purchase-receipts");

  const user = await requirePermission(request, `${base}:edit`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const receipt = await loadPurchaseReceipt(user.companyId, id);
  if (!receipt) throw new Response("Purchase Receipt tidak ditemukan.", { status: 404 });

  const [options, openLines] = await Promise.all([
    loadPurchaseReceiptOptions(user.companyId),
    loadPurchaseOrderOpenLines(user.companyId, receipt.purchaseOrderId),
  ]);

  return { options, receipt, openLines };
}

export async function action({ request, params }: ActionFunctionArgs) {
  const id = params.id;
  if (!id) return redirect("/procurement/purchase-receipts");

  const user = await requirePermission(request, `${base}:edit`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const parsed = parsePurchaseReceiptForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };

  try {
    await updatePurchaseReceipt(user.companyId, id, parsed.data);
    return redirect(`/procurement/purchase-receipts/${id}`);
  } catch (error) {
    return {
      success: false,
      message: error instanceof PurchaseRequestError ? error.message : "Gagal memperbarui receipt.",
    };
  }
}

export default function EditPurchaseReceiptRoute() {
  const { options, receipt, openLines } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            { label: "Purchase Receipts", to: "/procurement/purchase-receipts" },
            { label: "Edit" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Edit Purchase Receipt</h1>
      </div>
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <PurchaseReceiptForm
        key={receipt.id}
        options={options}
        initialOpenLines={openLines}
        initial={{
          id: receipt.id,
          receiptNumber: receipt.receiptNumber,
          status: receipt.status,
          purchaseOrderId: receipt.purchaseOrderId,
          orderNumber: receipt.orderNumber,
          vendorName: receipt.vendorName,
          receiptDate: receipt.receiptDate,
          vendorDeliveryRef: receipt.vendorDeliveryRef,
          description: receipt.description,
          lines: receipt.lines.map((l) => ({
            ...l,
            _key: l.id,
            itemCode: l.inventoryItem.split(" - ")[0] ?? "",
            itemName: l.inventoryItem.split(" - ").slice(1).join(" - "),
            uomCode: l.uom,
            branchName: l.branch,
            warehouseName: l.warehouse,
            requiredDate: null,
            locations: l.locationId ? [{ id: l.locationId, label: l.location }] : [],
          })),
        }}
        submitLabel="Save Changes"
      />
    </div>
  );
}
