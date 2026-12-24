import { redirect, useActionData, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { requirePermission } from "~/.server/session";
import {
  createPurchaseReceipt,
  loadPurchaseOrderOpenLines,
  loadPurchaseReceiptOptions,
  PurchaseRequestError,
} from "../purchase-receipt.server";
import { parsePurchaseReceiptForm } from "../purchase-receipt.schema";
import { PurchaseReceiptForm } from "../components/PurchaseReceiptForm";

const base = "procurement.purchase_receipts";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requirePermission(request, `${base}:create`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const url = new URL(request.url);
  const purchaseOrderId = url.searchParams.get("purchaseOrderId") ?? "";
  const poLinesOnly = url.searchParams.get("poLinesOnly") === "1";

  const openLines = purchaseOrderId
    ? await loadPurchaseOrderOpenLines(user.companyId, purchaseOrderId)
    : [];

  if (poLinesOnly) {
    return { options: null, initialPurchaseOrderId: purchaseOrderId, openLines };
  }

  return {
    options: await loadPurchaseReceiptOptions(user.companyId),
    initialPurchaseOrderId: purchaseOrderId,
    openLines,
  };
}

export async function action({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:create`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const parsed = parsePurchaseReceiptForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };

  try {
    const id = await createPurchaseReceipt(user.companyId, user.id, parsed.data);
    return redirect(`/procurement/purchase-receipts/${id}`);
  } catch (error) {
    return {
      success: false,
      message: error instanceof PurchaseRequestError ? error.message : "Gagal membuat receipt.",
    };
  }
}

export default function NewPurchaseReceiptRoute() {
  const { options, initialPurchaseOrderId, openLines } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  if (!options) return null;

  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            { label: "Purchase Receipts", to: "/procurement/purchase-receipts" },
            { label: "New" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">New Purchase Receipt</h1>
      </div>
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <PurchaseReceiptForm
        options={options}
        initial={{ purchaseOrderId: initialPurchaseOrderId }}
        initialOpenLines={openLines}
        submitLabel="Save Draft"
      />
    </div>
  );
}
