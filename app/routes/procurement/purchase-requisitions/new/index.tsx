import { redirect, useActionData, useLoaderData } from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { requirePermission } from "~/.server/session";
import {
  createPurchaseRequisition,
  loadPurchaseRequisitionOptions,
  PurchaseRequestError,
} from "../purchase-requisition.server";
import { parsePurchaseRequisitionForm } from "../purchase-requisition.schema";
import { PurchaseRequisitionForm } from "../components/PurchaseRequisitionForm";

const permission = "procurement.purchase_requisitions";
export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, `${permission}:create`);
  if (!user.companyId)
    throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  return { options: await loadPurchaseRequisitionOptions(user.companyId) };
}
export async function action({ request }: { request: Request }) {
  const user = await requirePermission(request, `${permission}:create`);
  if (!user.companyId)
    throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  const parsed = parsePurchaseRequisitionForm(await request.formData());
  if ("message" in parsed) return { success: false, message: parsed.message };
  try {
    const id = await createPurchaseRequisition(user.companyId, parsed.data);
    return redirect(`/procurement/purchase-requisitions/${id}`);
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof PurchaseRequestError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Gagal membuat Purchase Requisition.",
    };
  }
}
export default function NewPurchaseRequisitionRoute() {
  const { options } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            {
              label: "Purchase Requisitions",
              to: "/procurement/purchase-requisitions",
            },
            { label: "New" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">New Purchase Requisition</h1>
        <p className="mt-1 text-sm text-[#556b82]">
          Create a standalone requisition or add approved Purchase Request lines
          as optional sources.
        </p>
      </div>
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <PurchaseRequisitionForm options={options} submitLabel="Save Draft" />
    </div>
  );
}
