import { redirect, useActionData, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { requirePermission } from "~/.server/session";
import {
  createPurchaseReturn,
  loadEligiblePurchaseReceipts,
  loadPurchaseReceiptReturnableLines,
  loadPurchaseReturnOptions,
  PurchaseRequestError,
} from "../purchase-return.server";
import { parsePurchaseReturnForm } from "../purchase-return.schema";
import { PurchaseReturnForm } from "../components/PurchaseReturnForm";

const base = "procurement.purchase_returns";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requirePermission(request, `${base}:create`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const url = new URL(request.url);
  const vendorId = url.searchParams.get("vendorId") ?? "";
  const purchaseReceiptId = url.searchParams.get("purchaseReceiptId") ?? "";

  if (url.searchParams.get("optionsOnly") === "1") {
    return { receipts: await loadEligiblePurchaseReceipts(user.companyId, vendorId || undefined), lines: [] };
  }
  if (url.searchParams.get("linesOnly") === "1" && purchaseReceiptId) {
    return { receipts: null, lines: await loadPurchaseReceiptReturnableLines(user.companyId, purchaseReceiptId) };
  }

  return {
    options: await loadPurchaseReturnOptions(user.companyId),
    lines: purchaseReceiptId ? await loadPurchaseReceiptReturnableLines(user.companyId, purchaseReceiptId) : [],
  };
}

export async function action({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:create`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const parsed = parsePurchaseReturnForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };

  try {
    const id = await createPurchaseReturn(user.companyId, user.id, parsed.data);
    return redirect(`/procurement/purchase-returns/${id}`);
  } catch (error) {
    return {
      success: false,
      message: error instanceof PurchaseRequestError ? error.message : "Gagal membuat return.",
    };
  }
}

export default function NewPurchaseReturnRoute() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  if (!("options" in data) || !data.options) return null;

  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            { label: "Purchase Returns", to: "/procurement/purchase-returns" },
            { label: "New" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">New Purchase Return</h1>
      </div>
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionData.message}</div>
      )}
      <PurchaseReturnForm options={data.options} initialAvailableLines={data.lines} submitLabel="Save Draft" />
    </div>
  );
}