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
  loadEligibleReceiptLines,
  loadVendorInvoice,
  loadVendorInvoiceOptions,
  PurchaseRequestError,
  updateVendorInvoice,
} from "../vendor-invoice.server";
import { parseVendorInvoiceForm } from "../vendor-invoice.schema";
import { VendorInvoiceForm } from "../components/VendorInvoiceForm";

const base = "ap.vendor_invoices";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const id = params.id;
  if (!id) return redirect("/ap/vendor-invoices");
  const user = await requirePermission(request, `${base}:update`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const url = new URL(request.url);
  if (url.searchParams.get("intent") === "eligible-receipts") {
    const vendorId = url.searchParams.get("vendorId") ?? "";
    const currencyId = url.searchParams.get("currencyId") ?? "";
    const excludeApBillId = url.searchParams.get("excludeApBillId") ?? id;
    const eligibleReceipts =
      vendorId && currencyId
        ? await loadEligibleReceiptLines(user.companyId, vendorId, currencyId, excludeApBillId)
        : [];
    return { options: null, record: null, eligibleReceipts };
  }

  const record = await loadVendorInvoice(user.companyId, id);
  if (!record) throw new Response("Vendor Invoice tidak ditemukan.", { status: 404 });

  const [options, eligibleReceipts] = await Promise.all([
    loadVendorInvoiceOptions(user.companyId),
    loadEligibleReceiptLines(user.companyId, record.vendorId, record.currencyId, id),
  ]);
  return { options, record, eligibleReceipts };
}

export async function action({ request, params }: ActionFunctionArgs) {
  const id = params.id;
  if (!id) return redirect("/ap/vendor-invoices");
  const user = await requirePermission(request, `${base}:update`);
  if (!user.companyId) throw new Response("Company aktif tidak ditemukan.", { status: 403 });

  const parsed = parseVendorInvoiceForm(await request.formData());
  if (!parsed.success) return { success: false, message: parsed.message };
  try {
    await updateVendorInvoice(user.companyId, id, user.id, parsed.data);
    return redirect(`/ap/vendor-invoices/${id}`);
  } catch (error) {
    return {
      success: false,
      message: error instanceof PurchaseRequestError ? error.message : "Gagal update invoice.",
    };
  }
}

export default function EditVendorInvoiceRoute() {
  const { options, record, eligibleReceipts } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  if (!options || !record) return null;

  return (
    <div className="hz-root space-y-5">
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Accounts Payable" },
          { label: "Vendor Invoices", to: "/ap/vendor-invoices" },
          { label: record.billNumber, to: `/ap/vendor-invoices/${record.id}` },
          { label: "Edit" },
        ]}
      />
      {actionData?.success === false && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionData.message}
        </div>
      )}
      <VendorInvoiceForm
        key={record.id}
        options={options}
        eligibleReceipts={eligibleReceipts}
        receiptsEndpoint={`/ap/vendor-invoices/edit/${record.id}`}
        initial={{
          id: record.id,
          billNumber: record.billNumber,
          status: record.status,
          vendorId: record.vendorId,
          currencyId: record.currencyId,
          paymentTermId: record.paymentTermId,
          exchangeRate: record.exchangeRate,
          vendorInvoiceNumber: record.vendorInvoiceNumber,
          billDate: record.billDate,
          dueDate: record.dueDate,
          discountTotal: record.discountTotal,
          description: record.description,
          lines: record.lines.map((l) => ({
            _key: l.id,
            id: l.id,
            description: l.description,
            inventoryItemId: l.inventoryItemId,
            uomId: l.uomId,
            quantity: l.quantity,
            unitCost: l.unitCost,
            taxRate: l.taxRate,
            taxCodeId: l.taxCodeId,
            taxAccountId: "",
            accountId: l.accountId,
            branchId: l.branchId,
            costCenterId: l.costCenterId,
            receiptAllocations: l.receiptAllocations.map((a) => ({
              purchaseReceiptLineId: a.purchaseReceiptLineId,
              billedQuantity: a.billedQuantity,
              unitCost: a.unitCost,
            })),
          })),
        }}
        submitLabel="Save Changes"
      />
    </div>
  );
}