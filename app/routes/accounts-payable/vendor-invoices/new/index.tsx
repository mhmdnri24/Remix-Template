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
  createVendorInvoice,
  loadEligibleDirectOrderLines,
  loadEligibleReceiptLines,
  loadVendorInvoiceOptions,
  PurchaseRequestError,
} from "../vendor-invoice.server";
import { parseVendorInvoiceForm } from "../vendor-invoice.schema";
import { VendorInvoiceForm } from "../components/VendorInvoiceForm";

const base = "ap.vendor_invoices";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requirePermission(request, `${base}:create`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const url = new URL(request.url);
  const intent = url.searchParams.get("intent");
  const vendorId = url.searchParams.get("vendorId") ?? "";
  const currencyId = url.searchParams.get("currencyId") ?? "";

  if (intent === "eligible-allocations" || intent === "eligible-receipts") {
    const [eligibleReceipts, eligibleDirectOrders] =
      vendorId && currencyId
        ? await Promise.all([
            loadEligibleReceiptLines(user.companyId, vendorId, currencyId),
            loadEligibleDirectOrderLines(user.companyId, vendorId, currencyId),
          ])
        : [[], []];
    return { options: null, eligibleReceipts, eligibleDirectOrders };
  }

  const [options, eligibleReceipts, eligibleDirectOrders] = await Promise.all([
    loadVendorInvoiceOptions(user.companyId),
    vendorId && currencyId
      ? loadEligibleReceiptLines(user.companyId, vendorId, currencyId)
      : Promise.resolve([]),
    vendorId && currencyId
      ? loadEligibleDirectOrderLines(user.companyId, vendorId, currencyId)
      : Promise.resolve([]),
  ]);

  return { options, eligibleReceipts, eligibleDirectOrders };
}

export async function action({ request }: ActionFunctionArgs) {
  const user = await requirePermission(request, `${base}:create`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const parsed = parseVendorInvoiceForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };

  try {
    const id = await createVendorInvoice(user.companyId, user.id, parsed.data);
    return redirect(`/ap/vendor-invoices/${id}`);
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof PurchaseRequestError ? error.message : "Gagal membuat Vendor Invoice.",
    };
  }
}

export default function NewVendorInvoiceRoute() {
  const { options, eligibleReceipts, eligibleDirectOrders } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  if (!options) return null;

  return (
    <div className="hz-root space-y-5">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Accounts Payable" },
          { label: "Vendor Invoices", to: "/ap/vendor-invoices" },
          { label: "New" },
        ]}
      />
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <VendorInvoiceForm
        options={options}
        eligibleReceipts={eligibleReceipts}
        eligibleDirectOrders={eligibleDirectOrders}
        receiptsEndpoint="/ap/vendor-invoices/new"
        submitLabel="Save Draft"
      />
    </div>
  );
}