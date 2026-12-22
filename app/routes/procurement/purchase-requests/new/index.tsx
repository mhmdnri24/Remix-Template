import {
  useNavigation,
  useActionData,
  useLoaderData,
  redirect,
} from "react-router";
import { useEffect, useState } from "react";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { requirePermission } from "~/.server/session";
import {
  createPurchaseRequest,
  loadPurchaseRequestOptions,
  PurchaseRequestError,
} from "../purchase-request.server";
import { parsePurchaseRequestForm } from "../purchase-request.schema";
import { PurchaseRequestForm } from "../components/PurchaseRequestForm";

const permission = "procurement.purchase_requests";
export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(request, `${permission}:create`);
  if (!user.companyId)
    throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  return { options: await loadPurchaseRequestOptions(user.companyId) };
}
export async function action({ request }: { request: Request }) {
  const user = await requirePermission(request, `${permission}:create`);
  if (!user.companyId)
    throw new Response("Company aktif tidak ditemukan.", { status: 403 });
  const parsed = parsePurchaseRequestForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };
  try {
    const id = await createPurchaseRequest(
      user.companyId,
      user.id,
      parsed.data,
    );
    return redirect(`/procurement/purchase-requests/${id}`);
  } catch (error) {
    console.log(error)
    return {
      success: false,
      message:
        error instanceof PurchaseRequestError
          ? error.message
          : "Gagal membuat Purchase Request.",
    };
  }
}
export default function NewPurchaseRequestRoute() {
  const { options } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>();
  const [messages, setMessages] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    if (!actionData) return;
    const id = Date.now();
    setMessages((prev) => [...prev, { id, text: actionData.message }]);
    const timer = setTimeout(
      () => setMessages((prev) => prev.filter((x) => x.id !== id)),
      4000,
    );
    return () => clearTimeout(timer);
  }, [actionData]);
  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Procurement" },
            {
              label: "Purchase Requests",
              to: "/procurement/purchase-requests",
            },
            { label: "New" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">New Purchase Request</h1>
        <p className="mt-1 text-sm text-[#556b82]">
          Record an internal requirement. Vendor selection is not required.
        </p>
      </div>
      {actionData && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <PurchaseRequestForm
        options={options}
        submitting={navigation.state === "submitting"}
        submitLabel="Save Draft"
      />
      <ToastContainer messages={messages} />
    </div>
  );
}
