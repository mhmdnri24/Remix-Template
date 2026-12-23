// new/index.tsx
import { redirect, useActionData, useLoaderData } from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { requirePermission } from "~/.server/session";
import {
  createPurchaseOrder,
  loadPurchaseOrderOptions,
  PurchaseRequestError,
} from "../purchase-order.server";
import { parsePurchaseOrderForm } from "../purchase-order.schema";
import { PoForm } from "../components/PoForm";

const base = "procurement.purchase_orders";

export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:create`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  return { options: await loadPurchaseOrderOptions(user.companyId) };
}

export async function action({ request }: { request: Request }) {
  const user = await requirePermission(request, `${base}:create`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  const parsed = parsePurchaseOrderForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };
  try {
    const id = await createPurchaseOrder(user.companyId, user.id, parsed.data);
    return redirect(`/procurement/purchase-orders/${id}`);
  } catch (error) {
    return {
      success: false,
      message: error instanceof PurchaseRequestError ? error.message : "Gagal membuat PO.",
    };
  }
}

export default function NewPurchaseOrderRoute() {
  const { options } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            { label: "Purchase Orders", to: "/procurement/purchase-orders" },
            { label: "New" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">New Purchase Order</h1>
      </div>
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <PoForm options={options} submitLabel="Save Draft" />
    </div>
  );
}