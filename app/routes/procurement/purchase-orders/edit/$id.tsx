// edit/$id.tsx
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
  getPurchaseOrder,
  loadPurchaseOrderOptions,
  PurchaseRequestError,
  updatePurchaseOrder,
} from "../purchase-order.server";
import { parsePurchaseOrderForm } from "../purchase-order.schema";
import { PoForm } from "../components/PoForm";

const base = "procurement.purchase_orders";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const id = params.id;
  if (!id) {
    return redirect("/procurement/purchase-orders");
  }

  const user = await requirePermission(request, `${base}:update`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const initial = await getPurchaseOrder(user.companyId, id);
  if (!initial) throw new Response("Purchase order tidak ditemukan.", { status: 404 });

  return { options: await loadPurchaseOrderOptions(user.companyId), initial };
}

export async function action({ request, params }: ActionFunctionArgs) {
  const id = params.id;
  if (!id) {
    return redirect("/procurement/purchase-orders");
  }

  const user = await requirePermission(request, `${base}:update`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const parsed = parsePurchaseOrderForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };

  try {
    await updatePurchaseOrder(user.companyId, id, parsed.data);
    return redirect(`/procurement/purchase-orders/${id}`);
  } catch (error) {
    return {
      success: false,
      message: error instanceof PurchaseRequestError ? error.message : "Gagal memperbarui PO.",
    };
  }
}

export default function EditPurchaseOrderRoute() {
  const { options, initial } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            { label: "Purchase Orders", to: "/procurement/purchase-orders" },
            { label: "Edit" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Edit Purchase Order</h1>
      </div>
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <PoForm
        key={initial.id}
        initial={initial}
        options={options}
        submitLabel="Save Changes"
      />
    </div>
  );
}
