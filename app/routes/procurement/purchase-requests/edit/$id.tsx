import {
  useNavigation,
  useActionData,
  useLoaderData,
  redirect,
} from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { requirePermission } from "~/.server/session";
import {
  getPurchaseRequest,
  loadPurchaseRequestOptions,
  updatePurchaseRequest,
  PurchaseRequestError,
} from "../purchase-request.server";
import { parsePurchaseRequestForm } from "../purchase-request.schema";
import { PurchaseRequestForm } from "../components/PurchaseRequestForm";

const permission = "procurement.purchase_requests";
export async function loader({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}) {
  const user = await requirePermission(request, `${permission}:update`);
  if (!user.companyId || !params.id)
    throw new Response("Invalid request.", { status: 400 });
  const [record, options] = await Promise.all([
    getPurchaseRequest(user.companyId, params.id),
    loadPurchaseRequestOptions(user.companyId),
  ]);
  if (!record)
    throw new Response("Purchase Request tidak ditemukan.", { status: 404 });
  if (record.status !== "DRAFT" && record.status !== "REJECTED")
    throw new Response("Dokumen tidak dapat diedit pada status ini.", {
      status: 409,
    });
  return { record, options };
}
export async function action({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}) {
  const user = await requirePermission(request, `${permission}:update`);
  if (!user.companyId || !params.id)
    throw new Response("Invalid request.", { status: 400 });
  const parsed = parsePurchaseRequestForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };
  try {
    await updatePurchaseRequest(user.companyId, params.id, parsed.data);
    return redirect(`/procurement/purchase-requests/${params.id}`);
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof PurchaseRequestError
          ? error.message
          : "Gagal memperbarui Purchase Request.",
    };
  }
}
export default function EditPurchaseRequestRoute() {
  const { record, options } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>();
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
            {
              label: record.requestNumber,
              to: `/procurement/purchase-requests/${record.id}`,
            },
            { label: "Edit" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Edit {record.requestNumber}</h1>
      </div>
      {actionData && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <PurchaseRequestForm
        options={options}
        initial={record}
        submitting={navigation.state === "submitting"}
        submitLabel="Save Changes"
      />
    </div>
  );
}
