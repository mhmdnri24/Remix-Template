import { BigNumber } from "bignumber.js";
import { db } from "../../../../src/prisma/db";
import { assertLocation } from "../../../.server/procurement/location.server";
import { submitForApproval } from "../../../.server/approval-engine/approval-engine.server";
import { PurchaseRequestError } from "../../../.server/procurement/errors";
import {
  calculateProcurementProgress,
  type BillingState,
} from "../../../.server/procurement/procurement-progress.server";
import { purchaseOrderApprovalAdapter } from "./purchase-order.adapter";

export { PurchaseRequestError };

const p = db.orm.public;
const DOCUMENT_TYPE = "PURCHASE_ORDER" as const;

const dateText = (value: Date | string | null | undefined) =>
  value ? (value instanceof Date ? value : new Date(value)).toISOString().slice(0, 10) : null;

export type PurchaseOrderSourceType = "AWARD" | "DIRECT_PURCHASE" | "STANDALONE";
export type PurchaseOrderClosureMode = "AUTOMATIC" | "MANUAL";

export type PurchaseOrderLineInput = {
  id?: string | null;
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
};

export type PurchaseOrderInput = {
  sourceType: PurchaseOrderSourceType;
  closureMode?: PurchaseOrderClosureMode;
  vendorId: string;
  buyerId?: string | null;
  awardId?: string | null;
  directPurchaseId?: string | null;
  idempotencyKey?: string | null;
  vendorReferenceNumber?: string | null;
  orderDate: string;
  expectedDate?: string | null;
  currencyId: string;
  exchangeRate: string;
  freightAmount: string;
  costCenterId?: string | null;
  paymentTermId?: string | null;
  shippingMethodId?: string | null;
  description: string;
  lines: PurchaseOrderLineInput[];
};

function toDecimal(raw: string, label: string, opts?: { positive?: boolean; nonNegative?: boolean }) {
  const normalized = raw.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,6})?$/.test(normalized)) {
    throw new PurchaseRequestError(`${label} harus berupa angka desimal yang valid.`);
  }
  const bn = new BigNumber(normalized);
  if (opts?.positive && bn.lte(0)) {
    throw new PurchaseRequestError(`${label} harus lebih besar dari nol.`);
  }
  if (opts?.nonNegative && bn.lt(0)) {
    throw new PurchaseRequestError(`${label} tidak boleh negatif.`);
  }
  return bn;
}

async function resolveRequiresReceiptMap(
  q: typeof db.orm.public,
  lines: PurchaseOrderLineInput[],
) {
  const itemIds = Array.from(
    new Set(lines.map((l) => l.inventoryItemId).filter((v): v is string => Boolean(v))),
  );
  const [items, classes] = await Promise.all([
    itemIds.length ? q.InventoryItem.where((it) => it.id.in(itemIds)).all() : Promise.resolve([]),
    q.ItemClass.where({}).all(),
  ]);
  const itemMap = new Map(items.map((it) => [it.id, it]));
  const classMap = new Map(classes.map((ic) => [ic.id, ic]));

  const resolveForItem = (inventoryItemId: string | null | undefined): boolean => {
    if (!inventoryItemId) return false;
    const item = itemMap.get(inventoryItemId);
    if (!item) return false;
    if (typeof item.requiresReceiptOverride === "boolean") {
      return item.requiresReceiptOverride;
    }
    const itemClass = classMap.get(item.itemClassId);
    if (typeof itemClass?.requiresReceiptByDefault === "boolean") {
      return itemClass.requiresReceiptByDefault;
    }
    const effectiveType = item.itemTypeOverride ?? itemClass?.itemType;
    return effectiveType === "STOCK";
  };

  return { resolveForItem };
}

export function calculatePurchaseOrderTotals(
  lines: Array<{
    quantity: string | BigNumber;
    unitPrice: string | BigNumber;
    discountAmount?: string | BigNumber | null;
    taxAmount?: string | BigNumber | null;
  }>,
  freightAmount: string | BigNumber = "0",
  decimalPlaces = 2,
) {
  const round = (v: BigNumber) => v.decimalPlaces(decimalPlaces, BigNumber.ROUND_HALF_UP);

  const lineTotals = lines.map((l) => {
    const qty = new BigNumber(String(l.quantity).replace(",", ".") || "0");
    const price = new BigNumber(String(l.unitPrice).replace(",", ".") || "0");
    const discount = new BigNumber(String(l.discountAmount ?? 0).replace(",", ".") || "0");
    const tax = new BigNumber(String(l.taxAmount ?? 0).replace(",", ".") || "0");
    const gross = qty.times(price);
    const total = gross.minus(discount).plus(tax);
    return {
      gross: round(gross),
      discount: round(discount),
      tax: round(tax),
      total: round(total),
    };
  });

  const subtotal = round(lineTotals.reduce((a, x) => a.plus(x.gross), new BigNumber(0)));
  const discountTotal = round(lineTotals.reduce((a, x) => a.plus(x.discount), new BigNumber(0)));
  const taxTotal = round(lineTotals.reduce((a, x) => a.plus(x.tax), new BigNumber(0)));
  const freight = round(new BigNumber(String(freightAmount).replace(",", ".") || "0"));
  const grandTotal = round(subtotal.minus(discountTotal).plus(taxTotal).plus(freight));

  return { subtotal, discountTotal, taxTotal, freightAmount: freight, grandTotal, lineTotals };
}

async function validateAndBuildSource(
  q: typeof db.orm.public,
  companyId: string,
  input: PurchaseOrderInput,
  excludeOrderId?: string,
) {
  if (input.awardId && input.directPurchaseId) {
    throw new PurchaseRequestError("Award dan Direct Purchase tidak boleh terisi bersamaan.");
  }

  const vendor = await q.Vendor.where({ id: input.vendorId, companyId, isActive: true }).first();
  if (!vendor) throw new PurchaseRequestError("Vendor tidak valid atau tidak aktif.");

  const currency = await q.Currency.where({ id: input.currencyId, isActive: true }).first();
  if (!currency) throw new PurchaseRequestError("Currency tidak valid.");

  const exchangeRate = toDecimal(input.exchangeRate || "1", "Exchange Rate", { positive: true });
  const freightAmount = toDecimal(input.freightAmount || "0", "Freight Amount", { nonNegative: true });

  if (input.buyerId) {
    const member = await q.UserCompany.where({
      userId: input.buyerId,
      companyId,
      isActive: true,
    }).first();
    if (!member) {
      throw new PurchaseRequestError("Buyer tidak berada dalam scope company aktif.");
    }
  }

  if (input.costCenterId) {
    const cc = await q.CostCenter.where({ id: input.costCenterId, companyId, isActive: true }).first();
    if (!cc) throw new PurchaseRequestError("Cost Center tidak valid.");
  }
  if (input.paymentTermId) {
    const pt = await q.PaymentTerm.where({ id: input.paymentTermId, companyId, isActive: true }).first();
    if (!pt) throw new PurchaseRequestError("Payment Term tidak valid.");
  }
  if (input.shippingMethodId) {
    const sm = await q.ShippingMethod.where({
      id: input.shippingMethodId,
      companyId,
      isActive: true,
    }).first();
    if (!sm) throw new PurchaseRequestError("Shipping Method tidak valid.");
  }

  if (input.awardId) {
    const award = await q.PurchaseRequisitionAward.where({ id: input.awardId }).first();
    if (!award || award.status !== "APPROVED") {
      throw new PurchaseRequestError("Award tidak valid atau belum APPROVED.");
    }
    const req = await q.PurchaseRequisition.where({ id: award.requisitionId, companyId }).first();
    if (!req) throw new PurchaseRequestError("Award tidak berasal dari company aktif.");
    if (award.vendorId !== input.vendorId) {
      throw new PurchaseRequestError("Vendor PO harus sesuai dengan vendor pada Award.");
    }

    const existingOrders = (await q.PurchaseOrder.where({ companyId, awardId: award.id }).all()).filter(
      (o) => o.id !== excludeOrderId && o.status !== "CANCELLED",
    );
    const existingLines = existingOrders.length
      ? await q.PurchaseOrderLine.where((l) =>
          l.purchaseOrderId.in(existingOrders.map((o) => o.id)),
        ).all()
      : [];
    const quotLines = await q.VendorQuotationLine.where({
      vendorQuotationId: award.vendorQuotationId,
    }).all();

    for (const [idx, line] of input.lines.entries()) {
      const qty = toDecimal(line.quantity, `Quantity baris ${idx + 1}`, { positive: true });
      toDecimal(line.unitPrice, `Unit Price baris ${idx + 1}`, { nonNegative: true });
      toDecimal(line.discountAmount || "0", `Discount baris ${idx + 1}`, { nonNegative: true });
      toDecimal(line.taxAmount || "0", `Tax baris ${idx + 1}`, { nonNegative: true });

      if (line.quotationLineId) {
        const qLine = quotLines.find((ql) => ql.id === line.quotationLineId);
        if (!qLine) {
          throw new PurchaseRequestError(`Quotation line baris ${idx + 1} tidak sesuai Award.`);
        }
        const alreadyOrdered = existingLines
          .filter((el) => el.quotationLineId === qLine.id && el.status !== "CANCELLED")
          .reduce((s, el) => s.plus(String(el.quantity)), new BigNumber(0));
        const remaining = new BigNumber(String(qLine.quantity)).minus(alreadyOrdered);
        if (qty.gt(remaining)) {
          throw new PurchaseRequestError(
            `Quantity baris ${idx + 1} melebihi sisa kuantitas Award (${remaining.toString()}).`,
          );
        }
      }
    }
  }

  if (input.directPurchaseId) {
    const dp = await q.PurchaseRequisitionDirectPurchase.where({
      id: input.directPurchaseId,
    }).first();
    if (!dp || dp.status !== "CONFIRMED") {
      throw new PurchaseRequestError("Direct Purchase tidak valid atau belum CONFIRMED.");
    }
    const req = await q.PurchaseRequisition.where({ id: dp.requisitionId, companyId }).first();
    if (!req) throw new PurchaseRequestError("Direct Purchase tidak berasal dari company aktif.");
    if (dp.vendorId !== input.vendorId) {
      throw new PurchaseRequestError("Vendor PO harus sesuai dengan vendor Direct Purchase.");
    }

    const existingOrders = (
      await q.PurchaseOrder.where({ companyId, directPurchaseId: dp.id }).all()
    ).filter((o) => o.id !== excludeOrderId && o.status !== "CANCELLED");
    const existingLines = existingOrders.length
      ? await q.PurchaseOrderLine.where((l) =>
          l.purchaseOrderId.in(existingOrders.map((o) => o.id)),
        ).all()
      : [];
    const dpLines = await q.PurchaseRequisitionDirectPurchaseLine.where({
      directPurchaseId: dp.id,
    }).all();

    for (const [idx, line] of input.lines.entries()) {
      const qty = toDecimal(line.quantity, `Quantity baris ${idx + 1}`, { positive: true });
      toDecimal(line.unitPrice, `Unit Price baris ${idx + 1}`, { nonNegative: true });
      toDecimal(line.discountAmount || "0", `Discount baris ${idx + 1}`, { nonNegative: true });
      toDecimal(line.taxAmount || "0", `Tax baris ${idx + 1}`, { nonNegative: true });

      if (line.directPurchaseLineId) {
        const dLine = dpLines.find((dl) => dl.id === line.directPurchaseLineId);
        if (!dLine) {
          throw new PurchaseRequestError(
            `Direct Purchase line baris ${idx + 1} tidak sesuai sumber.`,
          );
        }
        const alreadyOrdered = existingLines
          .filter((el) => el.directPurchaseLineId === dLine.id && el.status !== "CANCELLED")
          .reduce((s, el) => s.plus(String(el.quantity)), new BigNumber(0));
        const remaining = new BigNumber(String(dLine.quantity)).minus(alreadyOrdered);
        if (qty.gt(remaining)) {
          throw new PurchaseRequestError(
            `Quantity baris ${idx + 1} melebihi sisa Direct Purchase (${remaining.toString()}).`,
          );
        }
      }
    }
  }

  if (!input.awardId && !input.directPurchaseId) {
    for (const [idx, line] of input.lines.entries()) {
      toDecimal(line.quantity, `Quantity baris ${idx + 1}`, { positive: true });
      toDecimal(line.unitPrice, `Unit Price baris ${idx + 1}`, { nonNegative: true });
      toDecimal(line.discountAmount || "0", `Discount baris ${idx + 1}`, { nonNegative: true });
      toDecimal(line.taxAmount || "0", `Tax baris ${idx + 1}`, { nonNegative: true });
    }
  }

  return { currency, exchangeRate, freightAmount };
}

export async function loadPurchaseOrderOptions(companyId: string) {
  const [
    vendors,
    currencies,
    costCenters,
    paymentTerms,
    shippingMethods,
    branches,
    warehouses,
    items,
    uoms,
    accounts,
    taxCodes,
    userCompanies,
    users,
    requisitions,
    awards,
    directPurchases,
    quotations,
    quotationLines,
    dpLines,
    existingOrders,
  ] = await Promise.all([
    p.Vendor.where({ companyId, isActive: true }).all(),
    p.Currency.where({ isActive: true }).all(),
    p.CostCenter.where({ companyId, isActive: true }).all(),
    p.PaymentTerm.where({ companyId, isActive: true }).all(),
    p.ShippingMethod.where({ companyId, isActive: true }).all(),
    p.Branch.where({ companyId, isActive: true }).all(),
    p.Warehouse.where({ isActive: true }).all(),
    p.InventoryItem.where({ isActive: true }).all(),
    p.UnitOfMeasure.where({ isActive: true }).all(),
    p.ChartOfAccount.where({ companyId, isActive: true, isPosting: true }).all(),
    p.TaxCode.where({ isActive: true }).all(),
    p.UserCompany.where({ companyId, isActive: true }).all(),
    p.AppUser.where({}).all(),
    p.PurchaseRequisition.where({ companyId }).all(),
    p.PurchaseRequisitionAward.where({ status: "APPROVED" }).all(),
    p.PurchaseRequisitionDirectPurchase.where({ status: "CONFIRMED" }).all(),
    p.VendorQuotation.where({}).all(),
    p.VendorQuotationLine.where({}).all(),
    p.PurchaseRequisitionDirectPurchaseLine.where({}).all(),
    p.PurchaseOrder.where({ companyId }).all(),
  ]);

  const activeOrders = existingOrders.filter((o) => o.status !== "CANCELLED");
  const activeOrderLines = activeOrders.length
    ? await p.PurchaseOrderLine.where((l) =>
        l.purchaseOrderId.in(activeOrders.map((o) => o.id)),
      ).all()
    : [];

  const reqLines = requisitions.length
    ? await p.PurchaseRequisitionLine.where((l) =>
        l.requisitionId.in(requisitions.map((r) => r.id)),
      ).all()
    : [];

  const companyReqIds = new Set(requisitions.map((r) => r.id));
  const branchIds = new Set(branches.map((b) => b.id));
  const vendorMap = new Map(vendors.map((v) => [v.id, v]));
  const userMap = new Map(users.map((u) => [u.id, u]));
  const reqLineMap = new Map(reqLines.map((rl) => [rl.id, rl]));

  const buyers = userCompanies
    .map((uc) => userMap.get(uc.userId))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map((u) => ({ id: u.id, label: `${u.fullName} (${u.email})` }));

  const awardSources = awards
    .filter((a) => companyReqIds.has(a.requisitionId))
    .map((a) => {
      const q = quotations.find((vq) => vq.id === a.vendorQuotationId);
      const qLines = quotationLines
        .filter((ql) => ql.vendorQuotationId === a.vendorQuotationId)
        .map((ql) => {
          const ordered = activeOrderLines
            .filter((ol) => ol.quotationLineId === ql.id)
            .reduce((s, ol) => s.plus(String(ol.quantity)), new BigNumber(0));
          const remaining = BigNumber.max(
            0,
            new BigNumber(String(ql.quantity)).minus(ordered),
          );
          const rl = reqLineMap.get(ql.requisitionLineId);
          return {
            quotationLineId: ql.id,
            requisitionLineId: ql.requisitionLineId,
            inventoryItemId: ql.inventoryItemId ?? "",
            branchId: rl?.branchId ?? branches[0]?.id ?? "",
            warehouseId: rl?.warehouseId ?? "",
            description: ql.description,
            uomId: ql.uomId,
            quantity: remaining.toString(),
            unitPrice: String(ql.unitPrice),
            discountAmount: String(ql.discountAmount),
            taxAmount: String(ql.taxAmount),
            requiredDate: dateText(ql.deliveryDate) ?? "",
          };
        })
        .filter((l) => Number(l.quantity) > 0);

      return {
        id: a.id,
        vendorId: a.vendorId,
        currencyId: a.currencyId,
        exchangeRate: String(a.exchangeRate),
        label: `Award ${a.id.slice(0, 8)} — ${vendorMap.get(a.vendorId)?.vendorName ?? "Vendor"}`,
        quotationId: q?.id ?? null,
        lines: qLines,
      };
    });

  const directPurchaseSources = directPurchases
    .filter((dp) => companyReqIds.has(dp.requisitionId))
    .map((dp) => {
      const lines = dpLines
        .filter((dl) => dl.directPurchaseId === dp.id)
        .map((dl) => {
          const ordered = activeOrderLines
            .filter((ol) => ol.directPurchaseLineId === dl.id)
            .reduce((s, ol) => s.plus(String(ol.quantity)), new BigNumber(0));
          const remaining = BigNumber.max(
            0,
            new BigNumber(String(dl.quantity)).minus(ordered),
          );
          const rl = reqLineMap.get(dl.requisitionLineId);
          return {
            directPurchaseLineId: dl.id,
            requisitionLineId: dl.requisitionLineId,
            inventoryItemId: rl?.inventoryItemId ?? "",
            branchId: rl?.branchId ?? branches[0]?.id ?? "",
            warehouseId: rl?.warehouseId ?? "",
            description: rl?.description ?? `Line ${dl.lineNumber}`,
            uomId: dl.uomId,
            quantity: remaining.toString(),
            unitPrice: String(dl.unitPrice),
            discountAmount: String(dl.discountAmount),
            taxAmount: String(dl.taxAmount),
            requiredDate: dateText(rl?.requiredDate) ?? "",
          };
        })
        .filter((l) => Number(l.quantity) > 0);

      return {
        id: dp.id,
        vendorId: dp.vendorId,
        currencyId: dp.currencyId,
        exchangeRate: String(dp.exchangeRate),
        label: `DP ${dp.id.slice(0, 8)} — ${vendorMap.get(dp.vendorId)?.vendorName ?? "Vendor"}`,
        lines,
      };
    });

  return {
    vendors: vendors.map((v) => ({ id: v.id, label: `${v.vendorCode} - ${v.vendorName}` })),
    buyers,
    currencies: currencies.map((c) => ({
      id: c.id,
      code: c.currencyCode,
      decimalPlaces: c.decimalPlaces,
      label: `${c.currencyCode} - ${c.currencyName}`,
    })),
    costCenters: costCenters.map((c) => ({ id: c.id, label: `${c.costCenterCode} - ${c.costCenterName}` })),
    paymentTerms: paymentTerms.map((t) => ({ id: t.id, label: `${t.termCode} - ${t.termName}` })),
    shippingMethods: shippingMethods.map((s) => ({ id: s.id, label: `${s.methodCode} - ${s.methodName}` })),
    branches: branches.map((b) => ({ id: b.id, label: `${b.branchCode} - ${b.branchName}` })),
    warehouses: warehouses
      .filter((w) => branchIds.has(w.branchId))
      .map((w) => ({ id: w.id, branchId: w.branchId, label: `${w.warehouseCode} - ${w.warehouseName}` })),
    items: items.map((i) => ({ id: i.id, label: `${i.itemCode} - ${i.itemName}`, uomId: i.baseUomId })),
    uoms: uoms.map((u) => ({ id: u.id, label: `${u.uomCode} - ${u.uomName}` })),
    accounts: accounts.map((a) => ({ id: a.id, label: `${a.accountCode} - ${a.accountName}` })),
    taxCodes: taxCodes.map((t) => ({ id: t.id, label: `${t.taxCode} - ${t.taxName}` })),
    awards: awardSources,
    directPurchases: directPurchaseSources,
  };
}

export async function listPurchaseOrders(companyId: string) {
  const [orders, vendors, currencies, centers, users, cycles] = await Promise.all([
    p.PurchaseOrder.where({ companyId }).all(),
    p.Vendor.where({ companyId }).all(),
    p.Currency.where({}).all(),
    p.CostCenter.where({ companyId }).all(),
    p.AppUser.where({}).all(),
    p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE }).all(),
  ]);

  const ids = orders.map((o) => o.id);
  const lines = ids.length
    ? await p.PurchaseOrderLine.where((l) => l.purchaseOrderId.in(ids)).all()
    : [];

  const vendorMap = new Map(vendors.map((v) => [v.id, v]));
  const currencyMap = new Map(currencies.map((c) => [c.id, c]));
  const centerMap = new Map(centers.map((c) => [c.id, c]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  return orders
    .map((row) => {
      const ownLines = lines.filter((l) => l.purchaseOrderId === row.id);
      const latestCycle = cycles
        .filter((c) => c.documentId === row.id)
        .sort((a, b) => b.cycleNumber - a.cycleNumber)[0];

      const sourceType: PurchaseOrderSourceType = row.awardId
        ? "AWARD"
        : row.directPurchaseId
          ? "DIRECT_PURCHASE"
          : "STANDALONE";

      return {
        id: row.id,
        orderNumber: row.orderNumber,
        orderDate: dateText(row.orderDate),
        expectedDate: dateText(row.expectedDate),
        vendorId: row.vendorId,
        vendorName: vendorMap.get(row.vendorId)?.vendorName ?? "—",
        buyerName: row.buyerId ? (userMap.get(row.buyerId)?.fullName ?? "—") : "—",
        sourceType,
        closureMode: (row.closureMode ?? "AUTOMATIC") as PurchaseOrderClosureMode,
        closedAt: row.closedAt?.toISOString() ?? null,
        closedById: row.closedById ?? null,
        costCenter: row.costCenterId ? (centerMap.get(row.costCenterId)?.costCenterName ?? "—") : "—",
        currencyCode: currencyMap.get(row.currencyId)?.currencyCode ?? "—",
        totalLines: ownLines.length,
        grandTotal: String(row.grandTotal ?? "0"),
        status: row.status,
        approvalStatus: latestCycle?.status ?? null,
        revisionNumber: row.revisionNumber,
        createdAt: row.createdAt.toISOString().slice(0, 10),
      };
    })
    .sort((a, b) => (b.orderDate ?? "").localeCompare(a.orderDate ?? ""));
}

export async function getPurchaseOrder(companyId: string, id: string) {
  const row = await p.PurchaseOrder.where({ id, companyId }).first();
  if (!row) return null;

  const [
    lines,
    vendors,
    currencies,
    centers,
    terms,
    shippingMethods,
    users,
    branches,
    warehouses,
    items,
    uoms,
    accounts,
    taxCodes,
    receipts,
    returns,
    amendments,
    cycles,
  ] = await Promise.all([
    p.PurchaseOrderLine.where({ purchaseOrderId: id }).all(),
    p.Vendor.where({ companyId }).all(),
    p.Currency.where({}).all(),
    p.CostCenter.where({ companyId }).all(),
    p.PaymentTerm.where({ companyId }).all(),
    p.ShippingMethod.where({ companyId }).all(),
    p.AppUser.where({}).all(),
    p.Branch.where({ companyId }).all(),
    p.Warehouse.where({}).all(),
    p.InventoryItem.where({}).all(),
    p.UnitOfMeasure.where({}).all(),
    p.ChartOfAccount.where({ companyId }).all(),
    p.TaxCode.where({}).all(),
    p.PurchaseReceipt.where({ companyId, purchaseOrderId: id }).all(),
    p.PurchaseReturn.where({ companyId, purchaseOrderId: id }).all(),
    p.PurchaseOrderAmendment.where({ companyId, purchaseOrderId: id }).all(),
    p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE, documentId: id }).all(),
  ]);
  const cycleIds = cycles.map((c) => c.id);
  const approvalHistories = cycleIds.length
    ? await p.ApprovalHistory.where((h) => h.approvalCycleId.in(cycleIds)).all()
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));
  const latestCycle = [...cycles].sort((a, b) => b.cycleNumber - a.cycleNumber)[0];

  const vendor = vendors.find((v) => v.id === row.vendorId);
  const currency = currencies.find((c) => c.id === row.currencyId);
  const center = centers.find((c) => c.id === row.costCenterId);
  const term = terms.find((t) => t.id === row.paymentTermId);
  const shipping = shippingMethods.find((s) => s.id === row.shippingMethodId);
  const buyer = users.find((u) => u.id === row.buyerId);

  const sourceType: PurchaseOrderSourceType = row.awardId
    ? "AWARD"
    : row.directPurchaseId
      ? "DIRECT_PURCHASE"
      : "STANDALONE";

  const reqLineIds = [...new Set(lines.map((l) => l.requisitionLineId).filter(Boolean))] as string[];
  const reqLines = reqLineIds.length
    ? await p.PurchaseRequisitionLine.where((rl) => rl.id.in(reqLineIds)).all()
    : [];
  const reqIds = [...new Set(reqLines.map((rl) => rl.requisitionId))];
  const requisitions = reqIds.length
    ? await p.PurchaseRequisition.where((r) => r.id.in(reqIds)).all()
    : [];

  const quotLineIds = [...new Set(lines.map((l) => l.quotationLineId).filter(Boolean))] as string[];
  const qLines = quotLineIds.length
    ? await p.VendorQuotationLine.where((ql) => ql.id.in(quotLineIds)).all()
    : [];
  const quotIds = [...new Set(qLines.map((ql) => ql.vendorQuotationId))];
  const quotations = quotIds.length
    ? await p.VendorQuotation.where((q) => q.id.in(quotIds)).all()
    : [];

  const poLineIds = lines.map((l) => l.id);
  const progress = await calculateProcurementProgress({ orm: db.orm }, companyId, [], poLineIds);
  const lineProgressMap = new Map(progress.orderLines.map((pl) => [pl.purchaseOrderLineId, pl]));
  const orderProgress = progress.orders[0];

  const receiptIds = receipts.map((r) => r.id);
  const allReceiptLines = receiptIds.length
    ? await p.PurchaseReceiptLine.where((rl) => rl.purchaseReceiptId.in(receiptIds)).all()
    : [];
  const receiptLineIds = allReceiptLines.map((rl) => rl.id);

  const [poSources, receiptSources, receiptAllocs, orderAllocs] = await Promise.all([
    p.ApBillSource.where({ purchaseOrderId: id }).all(),
    receiptIds.length
      ? p.ApBillSource.where((s) => s.purchaseReceiptId.in(receiptIds)).all()
      : Promise.resolve([]),
    receiptLineIds.length
      ? p.ApBillLineReceiptAllocation.where((a) =>
          a.purchaseReceiptLineId.in(receiptLineIds),
        ).all()
      : Promise.resolve([]),
    poLineIds.length
      ? p.ApBillLineOrderAllocation.where((a) => a.purchaseOrderLineId.in(poLineIds)).all()
      : Promise.resolve([]),
  ]);

  const allocBillLineIds = Array.from(
    new Set([
      ...receiptAllocs.map((a) => a.apBillLineId),
      ...orderAllocs.map((a) => a.apBillLineId),
    ]),
  );
  const allocBillLines = allocBillLineIds.length
    ? await p.ApBillLine.where((l) => l.id.in(allocBillLineIds)).all()
    : [];
  const billLineToBillId = new Map(allocBillLines.map((l) => [l.id, l.apBillId]));

  const relatedBillIds = Array.from(
    new Set([
      ...poSources.map((s) => s.apBillId),
      ...receiptSources.map((s) => s.apBillId),
      ...allocBillLines.map((l) => l.apBillId),
    ]),
  );
  const relatedBills = relatedBillIds.length
    ? await p.ApBill.where((b) => b.id.in(relatedBillIds)).all()
    : [];

  const activePostedBillStatuses = new Set(["POSTED", "PARTIALLY_PAID", "PAID"]);
  const activePostedBillIds = new Set(
    relatedBills.filter((b) => activePostedBillStatuses.has(b.status)).map((b) => b.id),
  );

  const allocatedAmountByBillId = new Map<string, BigNumber>();
  let totalBilledAmount = new BigNumber(0);
  for (const a of receiptAllocs) {
    const billId = billLineToBillId.get(a.apBillLineId);
    if (!billId) continue;
    const amt = new BigNumber(String(a.billedQuantity)).times(String(a.unitCost));
    allocatedAmountByBillId.set(billId, (allocatedAmountByBillId.get(billId) ?? new BigNumber(0)).plus(amt));
    if (activePostedBillIds.has(billId)) {
      totalBilledAmount = totalBilledAmount.plus(amt);
    }
  }
  for (const a of orderAllocs) {
    const billId = billLineToBillId.get(a.apBillLineId);
    if (!billId) continue;
    const amt = new BigNumber(String(a.billedQuantity)).times(String(a.unitCost));
    allocatedAmountByBillId.set(billId, (allocatedAmountByBillId.get(billId) ?? new BigNumber(0)).plus(amt));
    if (activePostedBillIds.has(billId)) {
      totalBilledAmount = totalBilledAmount.plus(amt);
    }
  }

  const mapBillingStatus = (state: BillingState | undefined): "NOT_BILLED" | "PARTIALLY_BILLED" | "BILLED" =>
    state === "FULLY_BILLED" ? "BILLED" : state === "PARTIALLY_BILLED" ? "PARTIALLY_BILLED" : "NOT_BILLED";

  const orderAmount = new BigNumber(String(row.grandTotal ?? "0"));
  const receivedAmount = lines.reduce((acc, line) => {
    const lp = lineProgressMap.get(line.id);
    const qty = new BigNumber(lp?.netReceivedQuantity ?? String(line.receivedQuantity));
    return acc.plus(qty.times(String(line.unitPrice)));
  }, new BigNumber(0));
  const outstandingBillingAmount = BigNumber.max(0, orderAmount.minus(totalBilledAmount));

  const receiptStatus: "OPEN" | "PARTIALLY_RECEIVED" | "RECEIVED" =
    orderProgress?.receivingState === "COMPLETED"
      ? "RECEIVED"
      : orderProgress?.receivingState === "PARTIAL"
        ? "PARTIALLY_RECEIVED"
        : "OPEN";
  const billingStatus = mapBillingStatus(orderProgress?.billingState);
  const closureStatus: "OPEN" | "CLOSED" = row.status === "CLOSED" ? "CLOSED" : "OPEN";

  return {
    id: row.id,
    orderNumber: row.orderNumber,
    orderDate: dateText(row.orderDate),
    expectedDate: dateText(row.expectedDate),
    submittedAt: row.submittedAt?.toISOString() ?? null,
    closureMode: (row.closureMode ?? "AUTOMATIC") as PurchaseOrderClosureMode,
    closedAt: row.closedAt?.toISOString() ?? null,
    closedById: row.closedById ?? null,
    vendorId: row.vendorId,
    vendorName: vendor?.vendorName ?? "—",
    vendorCode: vendor?.vendorCode ?? "—",
    vendorReferenceNumber: row.vendorReferenceNumber ?? "",
    buyerId: row.buyerId,
    buyerName: buyer?.fullName ?? "—",
    sourceType,
    awardId: row.awardId,
    directPurchaseId: row.directPurchaseId,
    sourceLabel:
      sourceType === "AWARD"
        ? `Award (${row.awardId!.slice(0, 8)})`
        : sourceType === "DIRECT_PURCHASE"
          ? `Direct Purchase (${row.directPurchaseId!.slice(0, 8)})`
          : "Standalone PO",
    costCenterId: row.costCenterId,
    costCenter: center ? `${center.costCenterCode} - ${center.costCenterName}` : "—",
    paymentTermId: row.paymentTermId,
    paymentTerm: term ? `${term.termCode} - ${term.termName}` : "—",
    shippingMethodId: row.shippingMethodId,
    shippingMethod: shipping ? `${shipping.methodCode} - ${shipping.methodName}` : "—",
    currencyId: row.currencyId,
    currencyCode: currency?.currencyCode ?? "—",
    exchangeRate: String(row.exchangeRate ?? "1"),
    subtotal: String(row.subtotal ?? "0"),
    discountTotal: String(row.discountTotal ?? "0"),
    taxTotal: String(row.taxTotal ?? "0"),
    freightAmount: String(row.freightAmount ?? "0"),
    grandTotal: String(row.grandTotal ?? "0"),
    description: row.description ?? "",
    revisionNumber: row.revisionNumber,
    status: row.status,
    approvalStatus: latestCycle?.status ?? null,
    billingSummary: {
      orderAmount: orderAmount.toFixed(2),
      receivedAmount: receivedAmount.toFixed(2),
      billedAmount: totalBilledAmount.toFixed(2),
      outstandingBillingAmount: outstandingBillingAmount.toFixed(2),
      receiptStatus,
      billingStatus,
      closureStatus,
    },
    lines: lines
      .sort((a, b) => a.lineNumber - b.lineNumber)
      .map((line) => {
        const item = items.find((i) => i.id === line.inventoryItemId);
        const branch = branches.find((b) => b.id === line.branchId);
        const warehouse = warehouses.find((w) => w.id === line.warehouseId);
        const uom = uoms.find((u) => u.id === line.uomId);
        const account = accounts.find((a) => a.id === line.accountId);
        const taxCode = taxCodes.find((t) => t.id === line.taxCodeId);
        const rl = reqLines.find((x) => x.id === line.requisitionLineId);
        const req = rl ? requisitions.find((r) => r.id === rl.requisitionId) : undefined;
        const ql = qLines.find((x) => x.id === line.quotationLineId);
        const q = ql ? quotations.find((vq) => vq.id === ql.vendorQuotationId) : undefined;
        const lp = lineProgressMap.get(line.id);

        const sourceRef = req
          ? `${req.requisitionNumber} / L${rl?.lineNumber ?? ""}`
          : q
            ? q.quotationNumber
            : line.directPurchaseLineId
              ? `DP Line ${line.directPurchaseLineId.slice(0, 6)}`
              : "Standalone";

        return {
          id: line.id,
          lineNumber: line.lineNumber,
          requisitionLineId: line.requisitionLineId ?? "",
          quotationLineId: line.quotationLineId ?? "",
          directPurchaseLineId: line.directPurchaseLineId ?? "",
          sourceRef,
          inventoryItemId: line.inventoryItemId ?? "",
          inventoryItem: item ? `${item.itemCode} - ${item.itemName}` : "—",
          description: line.description,
          requiresReceipt: Boolean(line.requiresReceipt),
          branchId: line.branchId,
          branch: branch?.branchName ?? "—",
          warehouseId: line.warehouseId,
          warehouse: warehouse?.warehouseName ?? "—",
          shipToAddress: line.shipToAddress ?? "",
          uomId: line.uomId,
          uom: uom?.uomCode ?? "—",
          quantity: String(line.quantity),
          receivedQuantity: lp?.receivedQuantity ?? String(line.receivedQuantity),
          returnedQuantity: lp?.returnedQuantity ?? String(line.returnedQuantity),
          netReceivedQuantity:
            lp?.netReceivedQuantity ??
            BigNumber.max(
              0,
              new BigNumber(String(line.receivedQuantity)).minus(String(line.returnedQuantity)),
            ).toString(),
          billedQuantity: lp?.billedQuantity ?? "0",
          outstandingBillingQuantity: lp?.unbilledReceivedQuantity ?? "0",
          billingStatus: mapBillingStatus(lp?.billingState),
          unitPrice: String(line.unitPrice),
          discountAmount: String(line.discountAmount),
          taxAmount: String(line.taxAmount),
          lineTotal: String(line.lineTotal),
          requiredDate: dateText(line.requiredDate),
          accountId: line.accountId ?? "",
          account: account ? `${account.accountCode} - ${account.accountName}` : "—",
          taxCodeId: line.taxCodeId ?? "",
          taxCode: taxCode?.taxCode ?? "—",
          status: line.status,
        };
      }),
    related: {
      requisitions: requisitions.map((r) => ({ id: r.id, number: r.requisitionNumber, status: r.status })),
      quotations: quotations.map((q) => ({ id: q.id, number: q.quotationNumber, status: q.status })),
    },
    receipts: receipts.map((r) => ({
      id: r.id,
      receiptNumber: r.receiptNumber,
      receiptDate: dateText(r.receiptDate),
      vendorDeliveryRef: r.vendorDeliveryRef ?? "—",
      status: r.status,
    })),
    apBills: relatedBills
      .sort((a, b) => a.billNumber.localeCompare(b.billNumber))
      .map((b) => ({
        id: b.id,
        billNumber: b.billNumber,
        vendorInvoiceNumber: b.vendorInvoiceNumber,
        billDate: dateText(b.billDate),
        grandTotal: String(b.grandTotal),
        allocatedAmount: (allocatedAmountByBillId.get(b.id) ?? new BigNumber(0)).toFixed(2),
        status: b.status,
      })),
    returns: returns.map((rt) => ({
      id: rt.id,
      returnNumber: rt.returnNumber,
      returnDate: dateText(rt.returnDate),
      reason: rt.reason ?? "—",
      status: rt.status,
    })),
    amendments: amendments.map((a) => ({
      id: a.id,
      amendmentNumber: a.amendmentNumber,
      amendmentDate: dateText(a.amendmentDate),
      revisionNumber: a.revisionNumber,
      reason: a.reason ?? "—",
      status: a.status,
    })),
    approvalCycles: cycles
      .sort((a, b) => a.cycleNumber - b.cycleNumber)
      .map((c) => ({
        cycleNumber: c.cycleNumber,
        status: c.status,
        submittedAt: c.submittedAt.toISOString(),
        completedAt: c.completedAt?.toISOString() ?? null,
      })),
    approvalHistory: approvalHistories
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((h) => ({
        id: h.id,
        action: h.action,
        description: h.description ?? "",
        actor: h.actorUserId ? (userMap.get(h.actorUserId)?.fullName ?? "System") : "System",
        createdAt: h.createdAt.toISOString(),
      })),
  };
}

export async function createPurchaseOrder(companyId: string, actorUserId: string, input: PurchaseOrderInput) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    if (input.idempotencyKey) {
      const existing = await q.PurchaseOrder.where({
        companyId,
        idempotencyKey: input.idempotencyKey,
      }).first();
      if (existing) return existing.id;
    }

    const { currency, exchangeRate, freightAmount } = await validateAndBuildSource(q, companyId, input);
    const { resolveForItem } = await resolveRequiresReceiptMap(q, input.lines);
    const totals = calculatePurchaseOrderTotals(input.lines, freightAmount, currency.decimalPlaces);

    const existingOrders = await q.PurchaseOrder.where({ companyId }).all();
    const prefix = `PO-${new Date().getUTCFullYear()}-`;
    const max = existingOrders.reduce((n, row) => {
      const val = row.orderNumber.startsWith(prefix) ? Number(row.orderNumber.slice(prefix.length)) : 0;
      return Number.isSafeInteger(val) ? Math.max(n, val) : n;
    }, 0);

    const header = await q.PurchaseOrder.create({
      companyId,
      vendorId: input.vendorId,
      buyerId: input.buyerId || actorUserId,
      awardId: input.awardId || null,
      directPurchaseId: input.directPurchaseId || null,
      idempotencyKey: input.idempotencyKey || null,
      vendorReferenceNumber: input.vendorReferenceNumber || null,
      costCenterId: input.costCenterId || null,
      paymentTermId: input.paymentTermId || null,
      shippingMethodId: input.shippingMethodId || null,
      closureMode: input.closureMode ?? "AUTOMATIC",
      orderNumber: `${prefix}${String(max + 1).padStart(5, "0")}`,
      orderDate: input.orderDate as never,
      expectedDate: (input.expectedDate || null) as never,
      currencyId: input.currencyId,
      exchangeRate,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxTotal: totals.taxTotal,
      freightAmount: totals.freightAmount,
      grandTotal: totals.grandTotal,
      description: input.description.trim() || null,
      status: "DRAFT",
    });

    for (const [idx, line] of input.lines.entries()) {
      await assertLocation(orm, companyId, line, `baris ${idx + 1}`, line.inventoryItemId || null);
      const lt = totals.lineTotals[idx]!;
      await q.PurchaseOrderLine.create({
        purchaseOrderId: header.id,
        lineNumber: idx + 1,
        requisitionLineId: line.requisitionLineId || null,
        quotationLineId: line.quotationLineId || null,
        directPurchaseLineId: line.directPurchaseLineId || null,
        inventoryItemId: line.inventoryItemId || null,
        description: line.description.trim(),
        requiresReceipt: resolveForItem(line.inventoryItemId),
        quantity: new BigNumber(line.quantity.replace(",", ".")),
        uomId: line.uomId,
        unitPrice: new BigNumber(line.unitPrice.replace(",", ".")),
        discountAmount: lt.discount,
        taxAmount: lt.tax,
        lineTotal: lt.total,
        requiredDate: (line.requiredDate || null) as never,
        accountId: line.accountId || null,
        taxCodeId: line.taxCodeId || null,
        branchId: line.branchId,
        warehouseId: line.warehouseId,
        shipToAddress: line.shipToAddress || null,
        status: "OPEN",
      });
    }

    return header.id;
  });
}

export async function updatePurchaseOrder(companyId: string, id: string, input: PurchaseOrderInput) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;
    const current = await q.PurchaseOrder.where({ id, companyId }).forUpdate().first();
    if (!current) throw new PurchaseRequestError("Purchase Order tidak ditemukan.", "NOT_FOUND");
    if (!["DRAFT", "REJECTED"].includes(current.status)) {
      throw new PurchaseRequestError(
        "Hanya Purchase Order berstatus DRAFT atau REJECTED yang dapat diedit.",
      );
    }

    const { currency, exchangeRate, freightAmount } = await validateAndBuildSource(
      q,
      companyId,
      input,
      id,
    );
    const { resolveForItem } = await resolveRequiresReceiptMap(q, input.lines);
    const totals = calculatePurchaseOrderTotals(input.lines, freightAmount, currency.decimalPlaces);

    await q.PurchaseOrder.where({ id, companyId }).updateFirst({
      vendorId: input.vendorId,
      buyerId: input.buyerId ?? current.buyerId,
      awardId: input.awardId || null,
      directPurchaseId: input.directPurchaseId || null,
      vendorReferenceNumber: input.vendorReferenceNumber || null,
      costCenterId: input.costCenterId || null,
      paymentTermId: input.paymentTermId || null,
      shippingMethodId: input.shippingMethodId || null,
      closureMode: input.closureMode ?? current.closureMode ?? "AUTOMATIC",
      orderDate: input.orderDate as never,
      expectedDate: (input.expectedDate || null) as never,
      currencyId: input.currencyId,
      exchangeRate,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxTotal: totals.taxTotal,
      freightAmount: totals.freightAmount,
      grandTotal: totals.grandTotal,
      description: input.description.trim() || null,
    });

    const oldLines = await q.PurchaseOrderLine.where({ purchaseOrderId: id }).all();
    for (const old of oldLines) {
      await q.PurchaseOrderLine.where({ id: old.id }).deleteFirst();
    }

    for (const [idx, line] of input.lines.entries()) {
      await assertLocation(orm, companyId, line, `baris ${idx + 1}`, line.inventoryItemId || null);
      const lt = totals.lineTotals[idx]!;
      await q.PurchaseOrderLine.create({
        purchaseOrderId: id,
        lineNumber: idx + 1,
        requisitionLineId: line.requisitionLineId || null,
        quotationLineId: line.quotationLineId || null,
        directPurchaseLineId: line.directPurchaseLineId || null,
        inventoryItemId: line.inventoryItemId || null,
        description: line.description.trim(),
        requiresReceipt: resolveForItem(line.inventoryItemId),
        quantity: new BigNumber(line.quantity.replace(",", ".")),
        uomId: line.uomId,
        unitPrice: new BigNumber(line.unitPrice.replace(",", ".")),
        discountAmount: lt.discount,
        taxAmount: lt.tax,
        lineTotal: lt.total,
        requiredDate: (line.requiredDate || null) as never,
        accountId: line.accountId || null,
        taxCodeId: line.taxCodeId || null,
        branchId: line.branchId,
        warehouseId: line.warehouseId,
        shipToAddress: line.shipToAddress || null,
        status: "OPEN",
      });
    }

    return id;
  });
}

export async function deletePurchaseOrderDraft(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const current = await q.PurchaseOrder.where({ id, companyId }).forUpdate().first();
    if (!current) throw new PurchaseRequestError("Purchase Order tidak ditemukan.", "NOT_FOUND");
    if (current.status !== "DRAFT") {
      throw new PurchaseRequestError("Hanya Purchase Order DRAFT yang dapat dihapus.");
    }
    const lines = await q.PurchaseOrderLine.where({ purchaseOrderId: id }).all();
    for (const line of lines) {
      await q.PurchaseOrderLine.where({ id: line.id }).deleteFirst();
    }
    await q.PurchaseOrder.where({ id, companyId }).deleteFirst();
  });
}

export async function submitPurchaseOrder(companyId: string, userId: string, id: string) {
  const row = await p.PurchaseOrder.where({ id, companyId }).first();
  if (!row) throw new PurchaseRequestError("Purchase Order tidak ditemukan.", "NOT_FOUND");
  if (!["DRAFT", "REJECTED"].includes(row.status)) {
    throw new PurchaseRequestError("Hanya PO DRAFT atau REJECTED yang dapat disubmit.");
  }

  const lines = await p.PurchaseOrderLine.where({ purchaseOrderId: id }).all();
  if (!lines.length) throw new PurchaseRequestError("PO harus memiliki minimal 1 baris.");

  const currency = await p.Currency.where({ id: row.currencyId, isActive: true }).first();
  if (!currency) throw new PurchaseRequestError("Currency PO tidak valid.");

  const totals = calculatePurchaseOrderTotals(lines, row.freightAmount, currency.decimalPlaces);
  await p.PurchaseOrder.where({ id, companyId }).updateFirst({
    subtotal: totals.subtotal,
    discountTotal: totals.discountTotal,
    taxTotal: totals.taxTotal,
    freightAmount: totals.freightAmount,
    grandTotal: totals.grandTotal,
  });

  const result = await submitForApproval({
    companyId,
    actorUserId: userId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
    adapter: purchaseOrderApprovalAdapter,
  });

  if (!result.success) {
    throw new PurchaseRequestError(result.message, result.status);
  }

  const nextStatus =
    result.status === "NOT_REQUIRED" || result.status === "APPROVED"
      ? "APPROVED"
      : "PENDING_APPROVAL";

  await p.PurchaseOrder.where({ id, companyId }).updateFirst({
    status: nextStatus,
    submittedAt: new Date(),
  });

  await p.AuditLog.create({
    userId,
    action: "SUBMIT",
    module: "PROCUREMENT",
    entityName: "PurchaseOrder",
    entityId: id,
    description: `Submit PO ${row.orderNumber} -> ${nextStatus}`,
  });

  return {
    status: nextStatus,
    message:
      nextStatus === "APPROVED"
        ? "Purchase Order disetujui sesuai kebijakan approval."
        : "Purchase Order berhasil disubmit untuk approval.",
  };
}

export async function syncPurchaseOrderApprovalOutcome(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const row = await q.PurchaseOrder.where({ id, companyId }).forUpdate().first();
    if (!row || row.status !== "PENDING_APPROVAL") return;

    const cycles = await q.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
    }).all();
    const latest = cycles.sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
    if (!latest || latest.status === "PENDING") return;

    if (latest.status === "APPROVED") {
      await q.PurchaseOrder.where({ id, companyId }).updateFirst({ status: "APPROVED" });
      await q.AuditLog.create({
        userId: latest.submittedById,
        action: "APPROVE",
        module: "PROCUREMENT",
        entityName: "PurchaseOrder",
        entityId: id,
        description: `PO ${row.orderNumber} disetujui melalui Approval Engine`,
        oldValues: { status: row.status },
        newValues: { status: "APPROVED", cycleStatus: latest.status },
      });
    } else if (latest.status === "REJECTED" || latest.status === "RETURNED") {
      await q.PurchaseOrder.where({ id, companyId }).updateFirst({ status: "DRAFT" });
      await q.AuditLog.create({
        userId: latest.submittedById,
        action: latest.status === "REJECTED" ? "REJECT" : "RETURN",
        module: "PROCUREMENT",
        entityName: "PurchaseOrder",
        entityId: id,
        description: `PO ${row.orderNumber} ${latest.status === "REJECTED" ? "ditolak" : "dikembalikan"} melalui Approval Engine`,
        oldValues: { status: row.status },
        newValues: { status: "DRAFT", cycleStatus: latest.status },
      });
    }
  });
}

export async function closePurchaseOrderManually(
  companyId: string,
  userId: string,
  id: string,
  reason?: string,
) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const row = await q.PurchaseOrder.where({ id, companyId }).forUpdate().first();
    if (!row) throw new PurchaseRequestError("Purchase Order tidak ditemukan.", "NOT_FOUND");
    if (row.status === "CLOSED") {
      return { status: "CLOSED", idempotent: true };
    }
    if (!["APPROVED", "PARTIALLY_RECEIVED", "RECEIVED"].includes(row.status)) {
      throw new PurchaseRequestError(
        "Hanya PO APPROVED, PARTIALLY_RECEIVED, atau RECEIVED yang dapat ditutup secara manual.",
      );
    }

    const now = new Date();
    const note = reason?.trim();
    await q.PurchaseOrder.where({ id, companyId }).updateFirst({
      status: "CLOSED",
      closedAt: now,
      closedById: userId,
      description: note
        ? row.description
          ? `${row.description} | Manual Close: ${note}`
          : `Manual Close: ${note}`
        : row.description,
    });

    await q.AuditLog.create({
      userId,
      action: "MANUAL_CLOSE",
      module: "PROCUREMENT",
      entityName: "PurchaseOrder",
      entityId: id,
      description: note
        ? `Manual close PO ${row.orderNumber}: ${note}`
        : `Manual close PO ${row.orderNumber}`,
      oldValues: { status: row.status },
      newValues: { status: "CLOSED", closedAt: now.toISOString(), closedById: userId },
    });

    return { status: "CLOSED", idempotent: false };
  });
}

export async function cancelPurchaseOrder(companyId: string, id: string, reason: string) {
  if (!reason.trim()) throw new PurchaseRequestError("Alasan pembatalan wajib diisi.");
  const row = await p.PurchaseOrder.where({ id, companyId }).first();
  if (!row) throw new PurchaseRequestError("Purchase Order tidak ditemukan.", "NOT_FOUND");
  if (!["DRAFT", "PENDING_APPROVAL"].includes(row.status)) {
    throw new PurchaseRequestError("Status PO tidak dapat dibatalkan.");
  }
  await p.PurchaseOrder.where({ id, companyId }).updateFirst({
    status: "CANCELLED",
    description: row.description
      ? `${row.description} | Cancelled: ${reason.trim()}`
      : `Cancelled: ${reason.trim()}`,
  });
}