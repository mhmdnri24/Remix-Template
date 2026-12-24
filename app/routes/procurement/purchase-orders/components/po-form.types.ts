import { BigNumber } from "bignumber.js";
import type { loadPurchaseOrderOptions, PurchaseOrderSourceType } from "../purchase-order.server";

export type PoOptions = Awaited<ReturnType<typeof loadPurchaseOrderOptions>>;
export type OptionItem = { id: string; label: string };

export type PoFormInitial = {
  id?: string;
  orderNumber?: string;
  status?: string;
  sourceType?: PurchaseOrderSourceType;
  vendorId?: string;
  buyerId?: string | null;
  awardId?: string | null;
  directPurchaseId?: string | null;
  vendorReferenceNumber?: string;
  orderDate?: string | null;
  expectedDate?: string | null;
  currencyId?: string;
  exchangeRate?: string;
  freightAmount?: string;
  costCenterId?: string | null;
  paymentTermId?: string | null;
  shippingMethodId?: string | null;
  description?: string;
  lines?: Array<{
    id?: string;
    requisitionLineId?: string | null;
    quotationLineId?: string | null;
    directPurchaseLineId?: string | null;
    inventoryItemId?: string | null;
    branchId: string;
    warehouseId: string;
    shipToAddress?: string | null;
    description: string;
    quantity: string;
    uomId: string;
    unitPrice: string;
    discountAmount: string;
    taxAmount: string;
    requiredDate?: string | null;
    accountId?: string | null;
    taxCodeId?: string | null;
  }>;
};

export type PoLine = NonNullable<PoFormInitial["lines"]>[number] & {
  _key: string;
  sourceRef?: string;
};

export type PoHead = ReturnType<typeof buildHead>;
export type BindField = (name: keyof PoHead) => {
  name: keyof PoHead;
  value: string;
  onChange: (e: { target: { value: string } }) => void;
};

export const poTabs = [
  { id: "details", label: "PO Lines" },
  { id: "source", label: "Source Selection" },
  { id: "terms", label: "Terms & Shipping" },
];

export const blankLine = (key: string, branchId = "", uomId = ""): PoLine => ({
  _key: key,
  id: "",
  requisitionLineId: "",
  quotationLineId: "",
  directPurchaseLineId: "",
  sourceRef: "Standalone",
  inventoryItemId: "",
  branchId,
  warehouseId: "",
  shipToAddress: "",
  description: "",
  quantity: "1",
  uomId,
  unitPrice: "0",
  discountAmount: "0",
  taxAmount: "0",
  requiredDate: "",
  accountId: "",
  taxCodeId: "",
});

export const resolveSourceType = (initial?: PoFormInitial): PurchaseOrderSourceType =>
  initial?.sourceType ??
  (initial?.awardId ? "AWARD" : initial?.directPurchaseId ? "DIRECT_PURCHASE" : "STANDALONE");

export const buildHead = (initial: PoFormInitial | undefined, options: PoOptions) => ({
  vendorId: initial?.vendorId ?? "",
  buyerId: initial?.buyerId ?? options.buyers[0]?.id ?? "",
  awardId: initial?.awardId ?? "",
  directPurchaseId: initial?.directPurchaseId ?? "",
  vendorReferenceNumber: initial?.vendorReferenceNumber ?? "",
  orderDate: initial?.orderDate ?? new Date().toISOString().slice(0, 10),
  expectedDate: initial?.expectedDate ?? "",
  currencyId: initial?.currencyId ?? options.currencies[0]?.id ?? "",
  exchangeRate: initial?.exchangeRate ?? "1",
  freightAmount: initial?.freightAmount ?? "0",
  costCenterId: initial?.costCenterId ?? "",
  paymentTermId: initial?.paymentTermId ?? "",
  shippingMethodId: initial?.shippingMethodId ?? "",
  description: initial?.description ?? "",
});

export const buildLines = (initial: PoFormInitial | undefined, options: PoOptions): PoLine[] =>
  initial?.lines?.length
    ? initial.lines.map((l, i) => ({
        ...l,
        id: l.id ?? "",
        requisitionLineId: l.requisitionLineId ?? "",
        quotationLineId: l.quotationLineId ?? "",
        directPurchaseLineId: l.directPurchaseLineId ?? "",
        inventoryItemId: l.inventoryItemId ?? "",
        branchId: l.branchId ?? options.branches[0]?.id ?? "",
        warehouseId: l.warehouseId ?? "",
        shipToAddress: l.shipToAddress ?? "",
        description: l.description ?? "",
        quantity: String(l.quantity ?? "1"),
        uomId: l.uomId ?? options.uoms[0]?.id ?? "",
        unitPrice: String(l.unitPrice ?? "0"),
        discountAmount: String(l.discountAmount ?? "0"),
        taxAmount: String(l.taxAmount ?? "0"),
        requiredDate: l.requiredDate ?? "",
        accountId: l.accountId ?? "",
        taxCodeId: l.taxCodeId ?? "",
        _key: l.id ? `line-${l.id}` : `old-${i}`,
        sourceRef: l.quotationLineId ? "Award" : l.directPurchaseLineId ? "Direct PO" : "Standalone",
      }))
    : [blankLine("new-0", options.branches[0]?.id ?? "", options.uoms[0]?.id ?? "")];

export const lineGross = (l: PoLine) =>
  new BigNumber(l.quantity || "0").multipliedBy(l.unitPrice || "0");

export const lineTotal = (l: PoLine) =>
  lineGross(l).minus(l.discountAmount || "0").plus(l.taxAmount || "0");
