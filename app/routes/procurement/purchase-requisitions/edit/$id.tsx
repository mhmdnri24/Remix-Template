
import { redirect, useActionData, useLoaderData } from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { requirePermission } from "~/.server/session";
import {
  getPurchaseRequisition,
  loadPurchaseRequisitionOptions,
  updatePurchaseRequisition,
  PurchaseRequestError,
} from "../purchase-requisition.server";
import { parsePurchaseRequisitionForm } from "../purchase-requisition.schema";
import { PurchaseRequisitionForm } from "../components/PurchaseRequisitionForm";

const permission = "procurement.purchase_requisitions";

export async function loader({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}) {
  const user = await requirePermission(request, `${permission}:update`);

  if (!user.companyId || !params.id) {
    throw new Response("Invalid request.", { status: 400 });
  }

  const [record, options] = await Promise.all([
    getPurchaseRequisition(user.companyId, params.id),
    loadPurchaseRequisitionOptions(user.companyId),
  ]);

  if (!record) {
    throw new Response("Purchase Requisition tidak ditemukan.", {
      status: 404,
    });
  }

  if (record.status !== "DRAFT" && record.status !== "REJECTED") {
    throw new Response("Dokumen tidak dapat diedit pada status ini.", {
      status: 409,
    });
  }

  return {
    record: {
      ...record,
      currencyId: record.currencyId ?? "",
      lines: record.lines
        .filter((line) => line.status !== "CANCELLED")
        .map((line) => ({
          ...line,
          requiredDate: line.requiredDate ?? "",
        })),
      
    },
    options,
  };
}

export async function action({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}) {
  const user = await requirePermission(request, `${permission}:update`);

  if (!user.companyId || !params.id) {
    throw new Response("Invalid request.", { status: 400 });
  }

  const parsed = parsePurchaseRequisitionForm(await request.formData());

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.message,
    };
  }

  try {
    await updatePurchaseRequisition(user.companyId, params.id, parsed.data);

    return redirect(
      `/procurement/purchase-requisitions/${params.id}`,
    );
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof PurchaseRequestError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Gagal memperbarui Purchase Requisition.",
    };
  }
}

export default function EditPurchaseRequisitionRoute() {
  const { record, options } = useLoaderData<typeof loader>();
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
            {
              label: record.requisitionNumber,
              to: `/procurement/purchase-requisitions/${record.id}`,
            },
            { label: "Edit" },
          ]}
        />

        <h1 className="mt-2 text-3xl font-bold">
          Edit {record.requisitionNumber}
        </h1>
      </div>

      {actionData && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}

      <PurchaseRequisitionForm
        options={options}
        initial={record}
        submitLabel="Save Changes"
      />
    </div>
  );
}
