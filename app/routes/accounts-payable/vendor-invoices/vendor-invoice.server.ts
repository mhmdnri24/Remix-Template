import { BigNumber } from "bignumber.js";
import { db } from "../../../../src/prisma/db";
import { PurchaseRequestError } from "../../../.server/procurement/errors";
import type { VendorInvoiceInput } from "./vendor-invoice.schema";
import {
  evaluatePurchaseOrderClosure,
  syncProcurementProgressForAllocations,
} from "~/.server/procurement/procurement-progress.server";
import { submitForApproval } from "~/.server/approval-engine/approval-engine.server";
import { apBillApprovalAdapter } from "./vendor-invoice.adapter";

export { PurchaseRequestError };

const p = db.orm.public;
const DOCUMENT_TYPE = "AP_BILL" as const;

const LOCKING_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "POSTED",
  "PARTIALLY_PAID",
  "PAID",
];

const DIRECT_BILLABLE_PO_STATUSES = new Set([
  "APPROVED",
  "PARTIALLY_RECEIVED",
  "RECEIVED",
  "CLOSED",
]);

function resolveLineRequiresReceipt(
  pol: { inventoryItemId?: string | null; requiresReceipt?: boolean | null },
  itemMap: Map<string, { itemClassId: string; itemTypeOverride?: string | null; requiresReceiptOverride?: boolean | null }>,
  classMap: Map<string, { itemType?: string | null; requiresReceiptByDefault?: boolean | null }>,
): boolean {
  if (typeof pol.requiresReceipt === "boolean") return pol.requiresReceipt;
  if (!pol.inventoryItemId) return false;
  const item = itemMap.get(pol.inventoryItemId);
  if (!item) return false;
  if (typeof item.requiresReceiptOverride === "boolean") {
    return item.requiresReceiptOverride;
  }
  const cls = classMap.get(item.itemClassId);
  if (typeof cls?.requiresReceiptByDefault === "boolean") {
    return cls.requiresReceiptByDefault;
  }
  return (item.itemTypeOverride ?? cls?.itemType) === "STOCK";
}

async function collectBillAllocations(q: typeof db.orm.public, apBillId: string) {
  const lines = await q.ApBillLine.where({ apBillId }).all();
  const receiptLineIds: string[] = [];
  const orderLineIds: string[] = [];

  for (const l of lines) {
    const [rAllocs, oAllocs] = await Promise.all([
      q.ApBillLineReceiptAllocation.where({ apBillLineId: l.id }).all(),
      q.ApBillLineOrderAllocation.where({ apBillLineId: l.id }).all(),
    ]);
    for (const a of rAllocs) receiptLineIds.push(a.purchaseReceiptLineId);
    for (const a of oAllocs) orderLineIds.push(a.purchaseOrderLineId);
  }

  return {
    receiptLineIds: Array.from(new Set(receiptLineIds)),
    orderLineIds: Array.from(new Set(orderLineIds)),
  };
}

const dateText = (v: Date | string | null | undefined) =>
  v ? (v instanceof Date ? v : new Date(v)).toISOString().slice(0, 10) : null;

function toBn(raw: string, label: string, opts?: { positive?: boolean; nonNegative?: boolean }) {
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

async function generateBillNumber(q: typeof db.orm.public, companyId: string) {
  const seq = await q.NumberingSequence.where({
    companyId,
    sequenceCode: "AP_BILL",
    isActive: true,
  }).first();

  if (seq) {
    const next = BigInt(seq.nextNumber);
    const numStr = String(next).padStart(seq.paddingLength, "0");
    await q.NumberingSequence.where({ id: seq.id }).updateFirst({ nextNumber: next + 1n });
    return `${seq.prefix ?? "BILL-"}${numStr}${seq.suffix ?? ""}`;
  }

  const existing = await q.ApBill.where({ companyId }).all();
  const prefix = `BILL-${new Date().getUTCFullYear()}-`;
  const max = existing.reduce((acc, b) => {
    const n = b.billNumber.startsWith(prefix) ? Number(b.billNumber.slice(prefix.length)) : 0;
    return Number.isSafeInteger(n) ? Math.max(acc, n) : acc;
  }, 0);
  return `${prefix}${String(max + 1).padStart(5, "0")}`;
}

export async function loadVendorInvoiceOptions(companyId: string) {
  const [vendors, currencies, paymentTerms, accounts, taxCodes, branches, costCenters, uoms] =
    await Promise.all([
      p.Vendor.where({ companyId, isActive: true }).all(),
      p.Currency.where({ isActive: true }).all(),
      p.PaymentTerm.where({ companyId, isActive: true }).all(),
      p.ChartOfAccount.where({ companyId, isActive: true, isPosting: true }).all(),
      p.TaxCode.where({ isActive: true }).all(),
      p.Branch.where({ companyId, isActive: true }).all(),
      p.CostCenter.where({ companyId, isActive: true }).all(),
      p.UnitOfMeasure.where({ isActive: true }).all(),
    ]);

  return {
    vendors: vendors.map((v) => ({
      id: v.id,
      vendorCode: v.vendorCode,
      vendorName: v.vendorName,
      currencyId: v.currencyId ?? "",
      paymentTermId: v.paymentTermId ?? "",
    })),
    currencies: currencies.map((c) => ({
      id: c.id,
      currencyCode: c.currencyCode,
      symbol: c.symbol ?? c.currencyCode,
    })),
    paymentTerms: paymentTerms.map((pt) => ({
      id: pt.id,
      termCode: pt.termCode,
      termName: pt.termName,
      dueDays: pt.dueDays,
    })),
    accounts: accounts.map((a) => ({
      id: a.id,
      label: `${a.accountCode} - ${a.accountName}`,
    })),
    taxCodes: taxCodes.map((t) => ({
      id: t.id,
      label: `${t.taxCode} (${String(t.taxRate)}%)`,
      taxRate: String(t.taxRate),
    })),
    branches: branches.map((b) => ({ id: b.id, label: `${b.branchCode} - ${b.branchName}` })),
    costCenters: costCenters.map((cc) => ({
      id: cc.id,
      label: `${cc.costCenterCode} - ${cc.costCenterName}`,
    })),
    uoms: uoms.map((u) => ({ id: u.id, uomCode: u.uomCode })),
  };
}

export async function loadEligibleReceiptLines(
  companyId: string,
  vendorId: string,
  currencyId: string,
  excludeApBillId?: string,
) {
  const [receipts, orders, allBills, allAllocations] = await Promise.all([
    p.PurchaseReceipt.where({ companyId, vendorId, status: "POSTED" }).all(),
    p.PurchaseOrder.where({ companyId, vendorId, currencyId }).all(),
    p.ApBill.where({ companyId }).all(),
    p.ApBillLineReceiptAllocation.where({}).all(),
  ]);

  const poMap = new Map(orders.map((o) => [o.id, o]));
  const eligibleReceipts = receipts.filter((r) => poMap.has(r.purchaseOrderId));
  if (!eligibleReceipts.length) return [];

  const lockingBillIds = new Set(
    allBills
      .filter((b) => LOCKING_STATUSES.includes(b.status) && b.id !== excludeApBillId)
      .map((b) => b.id),
  );
  const allBillLines = await p.ApBillLine.where({}).all();
  const lineToBillId = new Map(allBillLines.map((l) => [l.id, l.apBillId]));

  const receiptLines = await p.PurchaseReceiptLine.where((rl) =>
    rl.purchaseReceiptId.in(eligibleReceipts.map((r) => r.id)),
  ).all();

  const receiptLineIds = receiptLines.map((rl) => rl.id);
  const [returnLines, postedReturns] = await Promise.all([
    receiptLineIds.length
      ? p.PurchaseReturnLine.where((rtl) => rtl.purchaseReceiptLineId.in(receiptLineIds)).all()
      : Promise.resolve([]),
    p.PurchaseReturn.where({ companyId, status: "POSTED" }).all(),
  ]);
  const postedReturnIds = new Set(postedReturns.map((rt) => rt.id));
  const returnedByReceiptLine = new Map<string, BigNumber>();
  for (const rtl of returnLines) {
    if (!postedReturnIds.has(rtl.purchaseReturnId)) continue;
    const prev = returnedByReceiptLine.get(rtl.purchaseReceiptLineId) ?? new BigNumber(0);
    returnedByReceiptLine.set(rtl.purchaseReceiptLineId, prev.plus(String(rtl.quantity)));
  }

  const billedByReceiptLine = new Map<string, BigNumber>();
  for (const alloc of allAllocations) {
    const billId = lineToBillId.get(alloc.apBillLineId);
    if (!billId || !lockingBillIds.has(billId)) continue;
    const prev = billedByReceiptLine.get(alloc.purchaseReceiptLineId) ?? new BigNumber(0);
    billedByReceiptLine.set(
      alloc.purchaseReceiptLineId,
      prev.plus(String(alloc.billedQuantity)),
    );
  }

  const receiptMap = new Map(eligibleReceipts.map((r) => [r.id, r]));

  return receiptLines
    .map((rl) => {
      const pr = receiptMap.get(rl.purchaseReceiptId)!;
      const po = poMap.get(pr.purchaseOrderId)!;
      const accepted = new BigNumber(String(rl.acceptedQuantity));
      const returned = returnedByReceiptLine.get(rl.id) ?? new BigNumber(0);
      const netAccepted = BigNumber.max(0, accepted.minus(returned));
      const billed = billedByReceiptLine.get(rl.id) ?? new BigNumber(0);
      const available = BigNumber.max(0, netAccepted.minus(billed));
      return {
        purchaseReceiptId: pr.id,
        receiptNumber: pr.receiptNumber,
        purchaseOrderId: po.id,
        orderNumber: po.orderNumber,
        purchaseReceiptLineId: rl.id,
        lineNumber: rl.lineNumber,
        inventoryItemId: rl.inventoryItemId ?? "",
        uomId: rl.uomId,
        branchId: rl.branchId,
        costCenterId: null as string | null,
        description: rl.description,
        acceptedQuantity: accepted.toString(),
        returnedQuantity: returned.toString(),
        netReceivedQuantity: netAccepted.toString(),
        billedQuantity: billed.toString(),
        availableQuantity: available.toString(),
        unitCost: String(rl.unitCost),
      };
    })
    .filter((x) => new BigNumber(x.availableQuantity).gt(0));
}

export async function loadEligibleDirectOrderLines(
  companyId: string,
  vendorId: string,
  currencyId: string,
  excludeApBillId?: string,
) {
  const [orders, allBills, allOrderAllocs, allItems, allClasses] = await Promise.all([
    p.PurchaseOrder.where({ companyId, vendorId, currencyId }).all(),
    p.ApBill.where({ companyId }).all(),
    p.ApBillLineOrderAllocation.where({}).all(),
    p.InventoryItem.where({}).all(),
    p.ItemClass.where({}).all(),
  ]);

  const eligibleOrders = orders.filter((o) => DIRECT_BILLABLE_PO_STATUSES.has(o.status));
  if (!eligibleOrders.length) return [];

  const poMap = new Map(eligibleOrders.map((o) => [o.id, o]));
  const poLines = await p.PurchaseOrderLine.where((pol) =>
    pol.purchaseOrderId.in(eligibleOrders.map((o) => o.id)),
  ).all();

  const itemMap = new Map(allItems.map((it) => [it.id, it]));
  const classMap = new Map(allClasses.map((ic) => [ic.id, ic]));

  const directBillableLines = poLines.filter((pol) => {
    if (pol.status === "CANCELLED") return false;
    return !resolveLineRequiresReceipt(pol, itemMap, classMap);
  });
  if (!directBillableLines.length) return [];

  const lockingBillIds = new Set(
    allBills
      .filter((b) => LOCKING_STATUSES.includes(b.status) && b.id !== excludeApBillId)
      .map((b) => b.id),
  );
  const allBillLines = await p.ApBillLine.where({}).all();
  const lineToBillId = new Map(allBillLines.map((l) => [l.id, l.apBillId]));

  const billedByOrderLine = new Map<string, BigNumber>();
  for (const alloc of allOrderAllocs) {
    const billId = lineToBillId.get(alloc.apBillLineId);
    if (!billId || !lockingBillIds.has(billId)) continue;
    const prev = billedByOrderLine.get(alloc.purchaseOrderLineId) ?? new BigNumber(0);
    billedByOrderLine.set(alloc.purchaseOrderLineId, prev.plus(String(alloc.billedQuantity)));
  }

  return directBillableLines
    .map((pol) => {
      const po = poMap.get(pol.purchaseOrderId)!;
      const ordered = new BigNumber(String(pol.quantity));
      const billed = billedByOrderLine.get(pol.id) ?? new BigNumber(0);
      const available = BigNumber.max(0, ordered.minus(billed));
      return {
        purchaseOrderId: po.id,
        orderNumber: po.orderNumber,
        purchaseOrderLineId: pol.id,
        lineNumber: pol.lineNumber,
        inventoryItemId: pol.inventoryItemId ?? "",
        uomId: pol.uomId,
        branchId: pol.branchId,
        costCenterId: po.costCenterId ?? null,
        accountId: pol.accountId ?? "",
        taxCodeId: pol.taxCodeId ?? "",
        description: pol.description,
        orderedQuantity: ordered.toString(),
        billedQuantity: billed.toString(),
        availableQuantity: available.toString(),
        unitCost: String(pol.unitPrice),
      };
    })
    .filter((x) => new BigNumber(x.availableQuantity).gt(0));
}

function computeTotals(input: VendorInvoiceInput) {
  const discountTotal = toBn(input.discountTotal, "Discount Total", { nonNegative: true });
  const rawSubs = input.lines.map((l) => ({
    line: l,
    subtotal: toBn(l.quantity, "Quantity", { positive: true })
      .times(toBn(l.unitCost, "Unit Cost", { nonNegative: true }))
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP),
  }));

  const subtotal = rawSubs.reduce((s, x) => s.plus(x.subtotal), new BigNumber(0));
  if (discountTotal.gt(subtotal)) {
    throw new PurchaseRequestError("Discount Total tidak boleh melebihi Subtotal.");
  }

  let allocatedDiscount = new BigNumber(0);
  let taxTotal = new BigNumber(0);

  const lines = rawSubs.map((x, idx) => {
    const isLast = idx === rawSubs.length - 1;
    let lineDisc = new BigNumber(0);
    if (subtotal.gt(0) && discountTotal.gt(0)) {
      if (isLast) lineDisc = discountTotal.minus(allocatedDiscount);
      else {
        lineDisc = x.subtotal
          .times(discountTotal)
          .div(subtotal)
          .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
        allocatedDiscount = allocatedDiscount.plus(lineDisc);
      }
    }
    const net = x.subtotal.minus(lineDisc);
    const rate = toBn(x.line.taxRate || "0", "Tax Rate", { nonNegative: true });
    const taxAmount = net.times(rate).div(100).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
    taxTotal = taxTotal.plus(taxAmount);
    return {
      lineNumber: idx + 1,
      subtotal: x.subtotal,
      taxAmount,
      lineTotal: x.subtotal.plus(taxAmount),
    };
  });

  const grandTotal = subtotal
    .minus(discountTotal)
    .plus(taxTotal)
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
  return { subtotal, discountTotal, taxTotal, grandTotal, lines };
}

async function lockAndValidateAllocations(
  tx: { orm: typeof db.orm },
  companyId: string,
  vendorId: string,
  currencyId: string,
  input: VendorInvoiceInput,
  excludeApBillId?: string,
) {
  const q = tx.orm.public;
  const receiptAllocs = input.lines.flatMap((l) => l.receiptAllocations);
  const orderAllocs = input.lines.flatMap((l) => l.orderAllocations);

  const uniqueReceiptLineIds = Array.from(
    new Set(receiptAllocs.map((a) => a.purchaseReceiptLineId)),
  );
  const uniqueOrderLineIds = Array.from(
    new Set(orderAllocs.map((a) => a.purchaseOrderLineId)),
  );

  for (const s of input.sources) {
    if (s.sourceType === "PURCHASE_ORDER" && s.purchaseOrderId) {
      const po = await q.PurchaseOrder.where({ id: s.purchaseOrderId, companyId }).first();
      if (
        !po ||
        po.vendorId !== vendorId ||
        po.currencyId !== currencyId ||
        !DIRECT_BILLABLE_PO_STATUSES.has(po.status)
      ) {
        throw new PurchaseRequestError(
          "Sumber PO tidak valid, CANCELLED, atau tidak sesuai Company/Vendor/Currency.",
        );
      }
    }
    if (s.sourceType === "PURCHASE_RECEIPT" && s.purchaseReceiptId) {
      const pr = await q.PurchaseReceipt.where({ id: s.purchaseReceiptId, companyId }).first();
      if (!pr || pr.vendorId !== vendorId || pr.status !== "POSTED") {
        throw new PurchaseRequestError(
          "Sumber Purchase Receipt wajib berstatus POSTED dan milik Vendor yang sama.",
        );
      }
    }
  }

  if (uniqueReceiptLineIds.length) {
    const receiptLines = await q.PurchaseReceiptLine.where((rl) =>
      rl.id.in(uniqueReceiptLineIds),
    )
      .forUpdate()
      .all();
    const rlMap = new Map(receiptLines.map((r) => [r.id, r]));

    const [allBills, allBillLines, allExistingAllocs, returnLines, postedReturns] = await Promise.all([
      q.ApBill.where({ companyId }).all(),
      q.ApBillLine.where({}).all(),
      q.ApBillLineReceiptAllocation.where((a) =>
        a.purchaseReceiptLineId.in(uniqueReceiptLineIds),
      ).all(),
      q.PurchaseReturnLine.where((rtl) =>
        rtl.purchaseReceiptLineId.in(uniqueReceiptLineIds),
      ).all(),
      q.PurchaseReturn.where({ companyId, status: "POSTED" }).all(),
    ]);
    const lockingBillIds = new Set(
      allBills
        .filter((b) => LOCKING_STATUSES.includes(b.status) && b.id !== excludeApBillId)
        .map((b) => b.id),
    );
    const lineToBillId = new Map(allBillLines.map((l) => [l.id, l.apBillId]));
    const postedReturnIds = new Set(postedReturns.map((rt) => rt.id));
    const returnedMap = new Map<string, BigNumber>();
    for (const rtl of returnLines) {
      if (!postedReturnIds.has(rtl.purchaseReturnId)) continue;
      returnedMap.set(
        rtl.purchaseReceiptLineId,
        (returnedMap.get(rtl.purchaseReceiptLineId) ?? new BigNumber(0)).plus(
          String(rtl.quantity),
        ),
      );
    }

    const billedMap = new Map<string, BigNumber>();
    for (const a of allExistingAllocs) {
      const billId = lineToBillId.get(a.apBillLineId);
      if (!billId || !lockingBillIds.has(billId)) continue;
      billedMap.set(
        a.purchaseReceiptLineId,
        (billedMap.get(a.purchaseReceiptLineId) ?? new BigNumber(0)).plus(
          String(a.billedQuantity),
        ),
      );
    }

    for (const a of receiptAllocs) {
      const rl = rlMap.get(a.purchaseReceiptLineId);
      if (!rl) throw new PurchaseRequestError("Purchase Receipt Line tidak ditemukan.");
      const pr = await q.PurchaseReceipt.where({
        id: rl.purchaseReceiptId,
        companyId,
      }).first();
      if (!pr || pr.status !== "POSTED" || pr.vendorId !== vendorId) {
        throw new PurchaseRequestError(
          "Alokasi hanya boleh mengacu ke Purchase Receipt POSTED milik Vendor.",
        );
      }
      const po = await q.PurchaseOrder.where({
        id: pr.purchaseOrderId,
        companyId,
      }).first();
      if (po && po.currencyId !== currencyId) {
        throw new PurchaseRequestError("Currency receipt tidak kompatibel dengan header invoice.");
      }

      const billedQty = toBn(a.billedQuantity, "Billed Qty", { positive: true });
      const accepted = new BigNumber(String(rl.acceptedQuantity));
      const returned = returnedMap.get(rl.id) ?? new BigNumber(0);
      const netAccepted = BigNumber.max(0, accepted.minus(returned));
      const alreadyBilled = billedMap.get(rl.id) ?? new BigNumber(0);
      if (billedQty.plus(alreadyBilled).gt(netAccepted)) {
        throw new PurchaseRequestError(
          "Billed Qty melebihi Available Qty (netReceivedQuantity - billedQuantity).",
        );
      }
      billedMap.set(rl.id, alreadyBilled.plus(billedQty));
    }
  }

  if (uniqueOrderLineIds.length) {
    const orderLines = await q.PurchaseOrderLine.where((pol) =>
      pol.id.in(uniqueOrderLineIds),
    )
      .forUpdate()
      .all();
    const polMap = new Map(orderLines.map((l) => [l.id, l]));

    const poIds = Array.from(new Set(orderLines.map((l) => l.purchaseOrderId)));
    const orders = poIds.length
      ? await q.PurchaseOrder.where((o) => o.id.in(poIds)).all()
      : [];
    const poMap = new Map(orders.map((o) => [o.id, o]));

    const itemIds = Array.from(
      new Set(
        orderLines
          .map((l) => l.inventoryItemId)
          .filter((v): v is string => Boolean(v)),
      ),
    );
    const [items, classes, allReceiptLinesForPoLines] = await Promise.all([
      itemIds.length
        ? q.InventoryItem.where((it) => it.id.in(itemIds)).all()
        : Promise.resolve([]),
      q.ItemClass.where({}).all(),
      q.PurchaseReceiptLine.where((rl) =>
        rl.purchaseOrderLineId.in(uniqueOrderLineIds),
      ).all(),
    ]);
    const itemMap = new Map(items.map((it) => [it.id, it]));
    const classMap = new Map(classes.map((ic) => [ic.id, ic]));
    const poLinesWithReceipts = new Set(
      allReceiptLinesForPoLines.map((rl) => rl.purchaseOrderLineId),
    );

    const allBills = await q.ApBill.where({ companyId }).all();
    const lockingBillIds = new Set(
      allBills
        .filter((b) => LOCKING_STATUSES.includes(b.status) && b.id !== excludeApBillId)
        .map((b) => b.id),
    );
    const allBillLines = await q.ApBillLine.where({}).all();
    const lineToBillId = new Map(allBillLines.map((l) => [l.id, l.apBillId]));
    const allExistingOrderAllocs = await q.ApBillLineOrderAllocation.where((a) =>
      a.purchaseOrderLineId.in(uniqueOrderLineIds),
    ).all();

    const billedMap = new Map<string, BigNumber>();
    for (const a of allExistingOrderAllocs) {
      const billId = lineToBillId.get(a.apBillLineId);
      if (!billId || !lockingBillIds.has(billId)) continue;
      billedMap.set(
        a.purchaseOrderLineId,
        (billedMap.get(a.purchaseOrderLineId) ?? new BigNumber(0)).plus(
          String(a.billedQuantity),
        ),
      );
    }

    for (const line of input.lines) {
      if (line.receiptAllocations.length > 0 && line.orderAllocations.length > 0) {
        throw new PurchaseRequestError(
          "Satu baris invoice tidak boleh mencampur Receipt Allocation dan Direct PO Allocation.",
        );
      }
    }

    for (const a of orderAllocs) {
      const pol = polMap.get(a.purchaseOrderLineId);
      if (!pol) throw new PurchaseRequestError("Purchase Order Line tidak ditemukan.");
      if (pol.status === "CANCELLED") {
        throw new PurchaseRequestError("Purchase Order Line yang CANCELLED tidak dapat ditagih.");
      }

      const po = poMap.get(pol.purchaseOrderId);
      if (
        !po ||
        po.companyId !== companyId ||
        po.vendorId !== vendorId ||
        po.currencyId !== currencyId ||
        !DIRECT_BILLABLE_PO_STATUSES.has(po.status)
      ) {
        throw new PurchaseRequestError(
          "Direct PO Allocation hanya boleh mengacu ke PO aktif milik Vendor & Currency yang sama.",
        );
      }

      if (resolveLineRequiresReceipt(pol, itemMap, classMap)) {
        throw new PurchaseRequestError(
          "Baris PO ini mewajibkan Receipt (requiresReceipt=true) dan harus ditagih melalui Purchase Receipt.",
        );
      }

      if (poLinesWithReceipts.has(pol.id)) {
        throw new PurchaseRequestError(
          "Baris PO yang sudah memiliki Purchase Receipt tidak boleh ditagih lewat Direct PO.",
        );
      }

      const billedQty = toBn(a.billedQuantity, "Billed Qty", { positive: true });
      const ordered = new BigNumber(String(pol.quantity));
      const alreadyBilled = billedMap.get(pol.id) ?? new BigNumber(0);
      if (billedQty.plus(alreadyBilled).gt(ordered)) {
        throw new PurchaseRequestError(
          "Billed Qty melebihi sisa kuantitas PO Line (quantity - billedQuantity).",
        );
      }
      billedMap.set(pol.id, alreadyBilled.plus(billedQty));
    }
  }
}

export async function createVendorInvoice(
  companyId: string,
  actorUserId: string,
  input: VendorInvoiceInput,
) {
  const totals = computeTotals(input);

  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    await lockAndValidateAllocations(tx, companyId, input.vendorId, input.currencyId, input);

    const billNumber = await generateBillNumber(q, companyId);
    const created = await q.ApBill.create({
      companyId,
      vendorId: input.vendorId,
      currencyId: input.currencyId,
      paymentTermId: input.paymentTermId ?? null,
      exchangeRate: toBn(input.exchangeRate, "Exchange Rate", { positive: true }),
      billNumber,
      vendorInvoiceNumber: input.vendorInvoiceNumber,
      billDate: input.billDate as never,
      dueDate: input.dueDate as never,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxTotal: totals.taxTotal,
      grandTotal: totals.grandTotal,
      paidAmount: new BigNumber(0),
      outstandingAmount: totals.grandTotal,
      status: "DRAFT",
      description: input.description ?? null,
    });

    for (const s of input.sources) {
      await q.ApBillSource.create({
        apBillId: created.id,
        sourceType: s.sourceType,
        purchaseOrderId: s.purchaseOrderId ?? null,
        purchaseReceiptId: s.purchaseReceiptId ?? null,
      });
    }

    for (const [idx, line] of input.lines.entries()) {
      const calc = totals.lines[idx];
      const createdLine = await q.ApBillLine.create({
        apBillId: created.id,
        lineNumber: calc.lineNumber,
        description: line.description ?? null,
        inventoryItemId: line.inventoryItemId ?? null,
        uomId: line.uomId ?? null,
        quantity: toBn(line.quantity, "Quantity", { positive: true }),
        unitCost: toBn(line.unitCost, "Unit Cost", { nonNegative: true }),
        subtotal: calc.subtotal,
        taxAmount: calc.taxAmount,
        lineTotal: calc.lineTotal,
        accountId: line.accountId,
        taxAccountId: line.taxAccountId ?? null,
        taxCodeId: line.taxCodeId ?? null,
        taxRate: toBn(line.taxRate || "0", "Tax Rate", { nonNegative: true }),
        branchId: line.branchId ?? null,
        costCenterId: line.costCenterId ?? null,
      });

      for (const a of line.receiptAllocations) {
        await q.ApBillLineReceiptAllocation.create({
          apBillLineId: createdLine.id,
          purchaseReceiptLineId: a.purchaseReceiptLineId,
          billedQuantity: toBn(a.billedQuantity, "Billed Qty", { positive: true }),
          unitCost: toBn(a.unitCost, "Unit Cost", { nonNegative: true }),
        });
      }

      for (const a of line.orderAllocations) {
        await q.ApBillLineOrderAllocation.create({
          apBillLineId: createdLine.id,
          purchaseOrderLineId: a.purchaseOrderLineId,
          billedQuantity: toBn(a.billedQuantity, "Billed Qty", { positive: true }),
          unitCost: toBn(a.unitCost, "Unit Cost", { nonNegative: true }),
        });
      }
    }

    await q.AuditLog.create({
      userId: actorUserId,
      action: "CREATE",
      module: "ACCOUNTS_PAYABLE",
      entityName: "ApBill",
      entityId: created.id,
      description: `Create Vendor Invoice ${created.billNumber}`,
      newValues: { status: "DRAFT", grandTotal: totals.grandTotal.toString() },
    });

    return created.id;
  });
}

export async function updateVendorInvoice(
  companyId: string,
  id: string,
  actorUserId: string,
  input: VendorInvoiceInput,
) {
  const totals = computeTotals(input);

  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const current = await q.ApBill.where({ id, companyId }).forUpdate().first();
    if (!current) throw new PurchaseRequestError("Vendor Invoice tidak ditemukan.", "NOT_FOUND");
    if (!["DRAFT", "REJECTED"].includes(current.status)) {
      throw new PurchaseRequestError("Hanya DRAFT atau REJECTED yang dapat diedit.");
    }
    const pendingCycle = await q.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
      status: "PENDING",
    }).first();
    if (pendingCycle) {
      throw new PurchaseRequestError(
        "Vendor Invoice sedang menunggu approval dan tidak dapat diedit.",
      );
    }

    await lockAndValidateAllocations(tx, companyId, input.vendorId, input.currencyId, input, id);

    await q.ApBill.where({ id, companyId }).updateFirst({
      vendorId: input.vendorId,
      currencyId: input.currencyId,
      paymentTermId: input.paymentTermId ?? null,
      exchangeRate: toBn(input.exchangeRate, "Exchange Rate", { positive: true }),
      vendorInvoiceNumber: input.vendorInvoiceNumber,
      billDate: input.billDate as never,
      dueDate: input.dueDate as never,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxTotal: totals.taxTotal,
      grandTotal: totals.grandTotal,
      outstandingAmount: totals.grandTotal.minus(String(current.paidAmount)),
      description: input.description ?? null,
    });

    const oldLines = await q.ApBillLine.where({ apBillId: id }).all();
    for (const ol of oldLines) {
      const [oldReceiptAllocs, oldOrderAllocs] = await Promise.all([
        q.ApBillLineReceiptAllocation.where({ apBillLineId: ol.id }).all(),
        q.ApBillLineOrderAllocation.where({ apBillLineId: ol.id }).all(),
      ]);
      for (const oa of oldReceiptAllocs) {
        await q.ApBillLineReceiptAllocation.where({ id: oa.id }).deleteFirst();
      }
      for (const oa of oldOrderAllocs) {
        await q.ApBillLineOrderAllocation.where({ id: oa.id }).deleteFirst();
      }
      await q.ApBillLine.where({ id: ol.id }).deleteFirst();
    }

    const oldSources = await q.ApBillSource.where({ apBillId: id }).all();
    for (const os of oldSources) {
      await q.ApBillSource.where({ id: os.id }).deleteFirst();
    }

    for (const s of input.sources) {
      await q.ApBillSource.create({
        apBillId: id,
        sourceType: s.sourceType,
        purchaseOrderId: s.purchaseOrderId ?? null,
        purchaseReceiptId: s.purchaseReceiptId ?? null,
      });
    }

    for (const [idx, line] of input.lines.entries()) {
      const calc = totals.lines[idx];
      const createdLine = await q.ApBillLine.create({
        apBillId: id,
        lineNumber: calc.lineNumber,
        description: line.description ?? null,
        inventoryItemId: line.inventoryItemId ?? null,
        uomId: line.uomId ?? null,
        quantity: toBn(line.quantity, "Quantity", { positive: true }),
        unitCost: toBn(line.unitCost, "Unit Cost", { nonNegative: true }),
        subtotal: calc.subtotal,
        taxAmount: calc.taxAmount,
        lineTotal: calc.lineTotal,
        accountId: line.accountId,
        taxAccountId: line.taxAccountId ?? null,
        taxCodeId: line.taxCodeId ?? null,
        taxRate: toBn(line.taxRate || "0", "Tax Rate", { nonNegative: true }),
        branchId: line.branchId ?? null,
        costCenterId: line.costCenterId ?? null,
      });

      for (const a of line.receiptAllocations) {
        await q.ApBillLineReceiptAllocation.create({
          apBillLineId: createdLine.id,
          purchaseReceiptLineId: a.purchaseReceiptLineId,
          billedQuantity: toBn(a.billedQuantity, "Billed Qty", { positive: true }),
          unitCost: toBn(a.unitCost, "Unit Cost", { nonNegative: true }),
        });
      }

      for (const a of line.orderAllocations) {
        await q.ApBillLineOrderAllocation.create({
          apBillLineId: createdLine.id,
          purchaseOrderLineId: a.purchaseOrderLineId,
          billedQuantity: toBn(a.billedQuantity, "Billed Qty", { positive: true }),
          unitCost: toBn(a.unitCost, "Unit Cost", { nonNegative: true }),
        });
      }
    }

    await q.AuditLog.create({
      userId: actorUserId,
      action: "UPDATE",
      module: "ACCOUNTS_PAYABLE",
      entityName: "ApBill",
      entityId: id,
      description: `Update Vendor Invoice ${current.billNumber}`,
      oldValues: { grandTotal: String(current.grandTotal) },
      newValues: { grandTotal: totals.grandTotal.toString() },
    });
  });
}

export async function submitVendorInvoice(companyId: string, actorUserId: string, id: string) {
  const preCheck = await p.ApBill.where({ id, companyId }).first();
  if (!preCheck) throw new PurchaseRequestError("Vendor Invoice tidak ditemukan.", "NOT_FOUND");
  if (!["DRAFT", "REJECTED"].includes(preCheck.status)) {
    throw new PurchaseRequestError("Hanya DRAFT atau REJECTED yang dapat disubmit.");
  }

  const approvalResult = await submitForApproval({
    companyId,
    actorUserId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
    adapter: apBillApprovalAdapter,
  });
  if (!approvalResult.success) {
    throw new PurchaseRequestError(approvalResult.message, approvalResult.status);
  }

  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const bill = await q.ApBill.where({ id, companyId }).forUpdate().first();
    if (!bill) throw new PurchaseRequestError("Vendor Invoice tidak ditemukan.", "NOT_FOUND");
    if (!["DRAFT", "REJECTED"].includes(bill.status)) {
      throw new PurchaseRequestError("Hanya DRAFT atau REJECTED yang dapat disubmit.");
    }

    const now = new Date();
    if (approvalResult.status === "NOT_REQUIRED" || approvalResult.status === "APPROVED") {
      await q.ApBill.where({ id, companyId }).updateFirst({
        status: "APPROVED",
        submittedAt: now,
        submittedById: actorUserId,
        approvedAt: now,
        approvedById: actorUserId,
      });
      await q.AuditLog.create({
        userId: actorUserId,
        action: "SUBMIT",
        module: "ACCOUNTS_PAYABLE",
        entityName: "ApBill",
        entityId: id,
        description: `Submit ${bill.billNumber} (${approvalResult.status}) -> APPROVED`,
      });
      return { status: "APPROVED" };
    }

    await q.ApBill.where({ id, companyId }).updateFirst({
      status: "PENDING_APPROVAL",
      submittedAt: now,
      submittedById: actorUserId,
    });
    await q.AuditLog.create({
      userId: actorUserId,
      action: "SUBMIT",
      module: "ACCOUNTS_PAYABLE",
      entityName: "ApBill",
      entityId: id,
      description: `Submit ${bill.billNumber} -> PENDING_APPROVAL`,
    });
    return { status: "PENDING_APPROVAL" };
  });
}

export async function syncApBillApprovalOutcome(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const bill = await q.ApBill.where({ id, companyId }).forUpdate().first();
    if (!bill || bill.status !== "PENDING_APPROVAL") return;

    const cycles = await q.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
    }).all();
    const latest = cycles.sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
    if (!latest || latest.status === "PENDING") return;

    if (latest.status === "APPROVED") {
      const tasks = await q.ApprovalTask.where({ approvalCycleId: latest.id }).all();
      const decisions = (
        await Promise.all(
          tasks.map((t) =>
            q.ApprovalDecision.where({ approvalTaskId: t.id, decision: "APPROVE" }).all(),
          ),
        )
      ).flat();
      const lastApprover = decisions.sort(
        (a, b) => b.decidedAt.getTime() - a.decidedAt.getTime(),
      )[0];

      await q.ApBill.where({ id, companyId }).updateFirst({
        status: "APPROVED",
        approvedAt: latest.completedAt ?? new Date(),
        approvedById: lastApprover?.actorUserId ?? latest.submittedById,
      });
      await q.AuditLog.create({
        userId: lastApprover?.actorUserId ?? latest.submittedById,
        action: "APPROVE",
        module: "ACCOUNTS_PAYABLE",
        entityName: "ApBill",
        entityId: id,
        description: `AP Bill ${bill.billNumber} disetujui melalui Approval Engine`,
        oldValues: { status: bill.status },
        newValues: { status: "APPROVED", cycleStatus: latest.status },
      });
    } else if (latest.status === "REJECTED") {
      await q.ApBill.where({ id, companyId }).updateFirst({ status: "REJECTED" });
      await q.AuditLog.create({
        userId: latest.submittedById,
        action: "REJECT",
        module: "ACCOUNTS_PAYABLE",
        entityName: "ApBill",
        entityId: id,
        description: `AP Bill ${bill.billNumber} ditolak melalui Approval Engine`,
        oldValues: { status: bill.status },
        newValues: { status: "REJECTED", cycleStatus: latest.status },
      });
    } else if (latest.status === "RETURNED") {
      await q.ApBill.where({ id, companyId }).updateFirst({ status: "DRAFT" });
      await q.AuditLog.create({
        userId: latest.submittedById,
        action: "RETURN",
        module: "ACCOUNTS_PAYABLE",
        entityName: "ApBill",
        entityId: id,
        description: `AP Bill ${bill.billNumber} dikembalikan ke DRAFT melalui Approval Engine`,
        oldValues: { status: bill.status },
        newValues: { status: "DRAFT", cycleStatus: latest.status },
      });
    }
  });
}

export async function postVendorInvoice(
  companyId: string,
  actorUserId: string,
  id: string,
  postingDate?: string,
) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const bill = await q.ApBill.where({ id, companyId }).forUpdate().first();
    if (!bill) throw new PurchaseRequestError("Vendor Invoice tidak ditemukan.", "NOT_FOUND");
    if (["POSTED", "PARTIALLY_PAID", "PAID"].includes(bill.status) && bill.journalEntryId) {
      return { journalEntryId: bill.journalEntryId, idempotent: true };
    }
    if (bill.status !== "APPROVED") {
      throw new PurchaseRequestError("Vendor Invoice harus APPROVED sebelum di-post.");
    }

    const approvalSetting = await q.ApprovalEntitySetting.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      isActive: true,
    }).first();
    if (approvalSetting?.requireApproval) {
      const cycles = await q.ApprovalCycle.where({
        companyId,
        documentType: DOCUMENT_TYPE,
        documentId: id,
      }).all();
      const latestCycle = cycles.sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
      if (!latestCycle || latestCycle.status !== "APPROVED") {
        throw new PurchaseRequestError(
          "Vendor Invoice wajib memiliki Approval Cycle yang APPROVED sebelum di-post.",
        );
      }
    }

    // Re-validasi alokasi secara transaksional saat POST (termasuk return/invoice konkuren)
    const [existingBillLines, existingSources] = await Promise.all([
      q.ApBillLine.where({ apBillId: id }).all(),
      q.ApBillSource.where({ apBillId: id }).all(),
    ]);
    const existingLineIds = existingBillLines.map((l) => l.id);
    const [existingReceiptAllocs, existingOrderAllocs] = existingLineIds.length
      ? await Promise.all([
          q.ApBillLineReceiptAllocation.where((a) =>
            a.apBillLineId.in(existingLineIds),
          ).all(),
          q.ApBillLineOrderAllocation.where((a) =>
            a.apBillLineId.in(existingLineIds),
          ).all(),
        ])
      : [[], []];

    if (existingReceiptAllocs.length || existingOrderAllocs.length || existingSources.length) {
      await lockAndValidateAllocations(
        tx,
        companyId,
        bill.vendorId,
        bill.currencyId,
        {
          vendorId: bill.vendorId,
          currencyId: bill.currencyId,
          paymentTermId: bill.paymentTermId ?? null,
          exchangeRate: String(bill.exchangeRate),
          vendorInvoiceNumber: bill.vendorInvoiceNumber,
          billDate: String(bill.billDate),
          dueDate: String(bill.dueDate),
          discountTotal: String(bill.discountTotal),
          description: bill.description ?? "",
          sources: existingSources.map((s) => ({
            sourceType: s.sourceType as "PURCHASE_ORDER" | "PURCHASE_RECEIPT",
            purchaseOrderId: s.purchaseOrderId ?? null,
            purchaseReceiptId: s.purchaseReceiptId ?? null,
          })),
          lines: existingBillLines.map((l) => ({
            description: l.description ?? "",
            inventoryItemId: l.inventoryItemId ?? null,
            uomId: l.uomId ?? null,
            quantity: String(l.quantity),
            unitCost: String(l.unitCost),
            taxRate: String(l.taxRate),
            taxCodeId: l.taxCodeId ?? null,
            taxAccountId: l.taxAccountId ?? null,
            accountId: l.accountId,
            branchId: l.branchId ?? null,
            costCenterId: l.costCenterId ?? null,
            receiptAllocations: existingReceiptAllocs
              .filter((a) => a.apBillLineId === l.id)
              .map((a) => ({
                purchaseReceiptLineId: a.purchaseReceiptLineId,
                billedQuantity: String(a.billedQuantity),
                unitCost: String(a.unitCost),
              })),
            orderAllocations: existingOrderAllocs
              .filter((a) => a.apBillLineId === l.id)
              .map((a) => ({
                purchaseOrderLineId: a.purchaseOrderLineId,
                billedQuantity: String(a.billedQuantity),
                unitCost: String(a.unitCost),
              })),
          })),
        },
        id,
      );
    }

    const effectiveDate = postingDate ? new Date(postingDate) : new Date(bill.billDate);
    const periods = await q.AccountingPeriod.where({ companyId, status: "OPEN" }).all();
    const openPeriod = periods.find(
      (pr) => new Date(pr.startDate) <= effectiveDate && new Date(pr.endDate) >= effectiveDate,
    );
    if (!openPeriod) {
      throw new PurchaseRequestError("Accounting Period untuk posting date tidak terbuka.");
    }

    const journalNumber = `JE-AP-${bill.billNumber}`;
    const je = await q.JournalEntry.create({
      companyId,
      branchId: null,
      fiscalYearId: openPeriod.fiscalYearId,
      accountingPeriodId: openPeriod.id,
      journalNumber,
      journalDate: effectiveDate as never,
      postingDate: effectiveDate as never,
      sourceModule: "ACCOUNTS_PAYABLE",
      sourceType: "AP_BILL",
      sourceId: bill.id,
      description: `AP Invoice ${bill.billNumber} (${bill.vendorInvoiceNumber})`,
      totalDebit: bill.grandTotal,
      totalCredit: bill.grandTotal,
      status: "POSTED",
      postedAt: new Date(),
      postedById: actorUserId,
      createdById: actorUserId,
    });

    await q.ApBill.where({ id, companyId }).updateFirst({
      status: "POSTED",
      journalEntryId: je.id,
      postedAt: new Date(),
      postedById: actorUserId,
    });

    const allocs = await collectBillAllocations(q, id);
    const progress = await syncProcurementProgressForAllocations(
      tx,
      companyId,
      allocs.receiptLineIds,
      allocs.orderLineIds,
    );
    const poClosures = await evaluatePurchaseOrderClosure(tx, companyId, progress, {
      actorUserId,
      sourceEvent: "AP_BILL_POSTED",
    });

    console.log(poClosures, " AP_BILL_POSTED");

    await q.AuditLog.create({
      userId: actorUserId,
      action: "POST",
      module: "ACCOUNTS_PAYABLE",
      entityName: "ApBill",
      entityId: id,
      description: `Post ${bill.billNumber} -> ${journalNumber}`,
    });

    return { journalEntryId: je.id, idempotent: false };
  });
}

export async function voidVendorInvoice(
  companyId: string,
  actorUserId: string,
  id: string,
  voidReason: string,
) {
  if (!voidReason.trim()) {
    throw new PurchaseRequestError("Alasan void wajib diisi.");
  }

  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const bill = await q.ApBill.where({ id, companyId }).forUpdate().first();
    if (!bill) throw new PurchaseRequestError("Vendor Invoice tidak ditemukan.", "NOT_FOUND");
    if (bill.status === "VOIDED") {
      throw new PurchaseRequestError("Vendor Invoice sudah VOIDED.");
    }
    if (["PARTIALLY_PAID", "PAID"].includes(bill.status)) {
      throw new PurchaseRequestError(
        "Invoice dengan pembayaran aktif tidak dapat langsung di-void.",
      );
    }

    const apps = await q.VendorPaymentApplication.where({ apBillId: id }).all();
    if (apps.some((a) => new BigNumber(String(a.appliedAmount)).gt(0))) {
      throw new PurchaseRequestError("Unapply/reverse pembayaran aktif terlebih dahulu.");
    }

    let reversalJournalId: string | null = null;
    if (bill.status === "POSTED" && bill.journalEntryId) {
      const orig = await q.JournalEntry.where({ id: bill.journalEntryId, companyId }).first();
      if (orig) {
        const rev = await q.JournalEntry.create({
          companyId,
          branchId: orig.branchId,
          fiscalYearId: orig.fiscalYearId,
          accountingPeriodId: orig.accountingPeriodId,
          journalNumber: `REV-${orig.journalNumber}`,
          journalDate: new Date() as never,
          postingDate: new Date() as never,
          sourceModule: "ACCOUNTS_PAYABLE",
          sourceType: "AP_BILL_VOID",
          sourceId: bill.id,
          description: `Reversal ${orig.journalNumber}: ${voidReason}`,
          totalDebit: orig.totalCredit,
          totalCredit: orig.totalDebit,
          status: "POSTED",
          postedAt: new Date(),
          postedById: actorUserId,
          reversalOfId: orig.id,
          reversalReason: voidReason,
          createdById: actorUserId,
        });
        reversalJournalId = rev.id;
      }
    }

    await q.ApBill.where({ id, companyId }).updateFirst({
      status: "VOIDED",
      voidedAt: new Date(),
      voidedById: actorUserId,
      voidReason,
      outstandingAmount: new BigNumber(0),
    });

    const allocs = await collectBillAllocations(q, id);
    const progress = await syncProcurementProgressForAllocations(
      tx,
      companyId,
      allocs.receiptLineIds,
      allocs.orderLineIds,
    );
    const poClosures = await evaluatePurchaseOrderClosure(tx, companyId, progress, {
      actorUserId,
      sourceEvent: "AP_BILL_VOIDED",
    });

    console.log(poClosures, " AP_BILL_VOIDED");

    await q.AuditLog.create({
      userId: actorUserId,
      action: reversalJournalId ? "REVERSAL" : "VOID",
      module: "ACCOUNTS_PAYABLE",
      entityName: "ApBill",
      entityId: id,
      description: voidReason,
    });
  });
}

export async function deleteVendorInvoiceDraft(
  companyId: string,
  actorUserId: string,
  id: string,
) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const bill = await q.ApBill.where({ id, companyId }).forUpdate().first();
    if (!bill) throw new PurchaseRequestError("Vendor Invoice tidak ditemukan.", "NOT_FOUND");
    if (bill.status !== "DRAFT") {
      throw new PurchaseRequestError("Hanya DRAFT yang dapat dihapus.");
    }

    const lines = await q.ApBillLine.where({ apBillId: id }).all();
    for (const l of lines) {
      const [rAllocs, oAllocs] = await Promise.all([
        q.ApBillLineReceiptAllocation.where({ apBillLineId: l.id }).all(),
        q.ApBillLineOrderAllocation.where({ apBillLineId: l.id }).all(),
      ]);
      for (const a of rAllocs) {
        await q.ApBillLineReceiptAllocation.where({ id: a.id }).deleteFirst();
      }
      for (const a of oAllocs) {
        await q.ApBillLineOrderAllocation.where({ id: a.id }).deleteFirst();
      }
      await q.ApBillLine.where({ id: l.id }).deleteFirst();
    }
    const sources = await q.ApBillSource.where({ apBillId: id }).all();
    for (const s of sources) {
      await q.ApBillSource.where({ id: s.id }).deleteFirst();
    }
    await q.ApBill.where({ id, companyId }).deleteFirst();

    await q.AuditLog.create({
      userId: actorUserId,
      action: "DELETE",
      module: "ACCOUNTS_PAYABLE",
      entityName: "ApBill",
      entityId: id,
      description: `Delete draft ${bill.billNumber}`,
    });
  });
}

export async function loadVendorInvoices(companyId: string) {
  const [bills, vendors, currencies, cycles] = await Promise.all([
    p.ApBill.where({ companyId }).all(),
    p.Vendor.where({ companyId }).all(),
    p.Currency.where({}).all(),
    p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE }).all(),
  ]);
  const vMap = new Map(vendors.map((v) => [v.id, v]));
  const cMap = new Map(currencies.map((c) => [c.id, c]));

  return bills
    .map((b) => {
      const latestCycle = cycles
        .filter((c) => c.documentId === b.id)
        .sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
      return {
        id: b.id,
        billNumber: b.billNumber,
        vendorInvoiceNumber: b.vendorInvoiceNumber,
        vendorId: b.vendorId,
        vendorName: vMap.get(b.vendorId)?.vendorName ?? "—",
        billDate: dateText(b.billDate),
        dueDate: dateText(b.dueDate),
        currencyCode: cMap.get(b.currencyId)?.currencyCode ?? "—",
        grandTotal: String(b.grandTotal),
        paidAmount: String(b.paidAmount),
        outstandingAmount: String(b.outstandingAmount),
        status: b.status,
        approvalStatus: latestCycle?.status ?? null,
      };
    })
    .sort((a, b) => (b.billDate ?? "").localeCompare(a.billDate ?? ""));
}

export async function loadVendorInvoice(companyId: string, id: string) {
  const bill = await p.ApBill.where({ id, companyId }).first();
  if (!bill) return null;

  const [vendor, currency, paymentTerm, lines, sources, paymentApps, accounts, taxCodes, cycles, users] =
    await Promise.all([
      p.Vendor.where({ id: bill.vendorId, companyId }).first(),
      p.Currency.where({ id: bill.currencyId }).first(),
      bill.paymentTermId
        ? p.PaymentTerm.where({ id: bill.paymentTermId, companyId }).first()
        : Promise.resolve(null),
      p.ApBillLine.where({ apBillId: id }).all(),
      p.ApBillSource.where({ apBillId: id }).all(),
      p.VendorPaymentApplication.where({ apBillId: id }).all(),
      p.ChartOfAccount.where({ companyId }).all(),
      p.TaxCode.where({}).all(),
      p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE, documentId: id }).all(),
      p.AppUser.where({}).all(),
    ]);
  const cycleIds = cycles.map((c) => c.id);
  const approvalHistories = cycleIds.length
    ? await p.ApprovalHistory.where((h) => h.approvalCycleId.in(cycleIds)).all()
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));
  const latestCycle = [...cycles].sort((a, b) => b.cycleNumber - a.cycleNumber)[0];

  const accMap = new Map(accounts.map((a) => [a.id, `${a.accountCode} - ${a.accountName}`]));
  const taxMap = new Map(taxCodes.map((t) => [t.id, t.taxCode]));

  const [receiptLineAllocs, orderLineAllocs] = await Promise.all([
    Promise.all(
      lines.map((l) => p.ApBillLineReceiptAllocation.where({ apBillLineId: l.id }).all()),
    ),
    Promise.all(
      lines.map((l) => p.ApBillLineOrderAllocation.where({ apBillLineId: l.id }).all()),
    ),
  ]);

  return {
    id: bill.id,
    billNumber: bill.billNumber,
    vendorInvoiceNumber: bill.vendorInvoiceNumber,
    vendorId: bill.vendorId,
    vendorName: vendor?.vendorName ?? "—",
    currencyId: bill.currencyId,
    currencyCode: currency?.currencyCode ?? "—",
    paymentTermId: bill.paymentTermId ?? "",
    paymentTermName: paymentTerm?.termName ?? "—",
    exchangeRate: String(bill.exchangeRate),
    billDate: dateText(bill.billDate),
    dueDate: dateText(bill.dueDate),
    subtotal: String(bill.subtotal),
    discountTotal: String(bill.discountTotal),
    taxTotal: String(bill.taxTotal),
    grandTotal: String(bill.grandTotal),
    paidAmount: String(bill.paidAmount),
    outstandingAmount: String(bill.outstandingAmount),
    status: bill.status,
    approvalStatus: latestCycle?.status ?? null,
    description: bill.description ?? "",
    journalEntryId: bill.journalEntryId ?? null,
    submittedAt: bill.submittedAt?.toISOString() ?? null,
    approvedAt: bill.approvedAt?.toISOString() ?? null,
    postedAt: bill.postedAt?.toISOString() ?? null,
    voidedAt: bill.voidedAt?.toISOString() ?? null,
    voidReason: bill.voidReason ?? "",
    sources: sources.map((s) => ({
      id: s.id,
      sourceType: s.sourceType,
      purchaseOrderId: s.purchaseOrderId,
      purchaseReceiptId: s.purchaseReceiptId,
    })),
    lines: lines
      .sort((a, b) => a.lineNumber - b.lineNumber)
      .map((l, idx) => ({
        id: l.id,
        lineNumber: l.lineNumber,
        description: l.description ?? "",
        inventoryItemId: l.inventoryItemId ?? "",
        uomId: l.uomId ?? "",
        quantity: String(l.quantity),
        unitCost: String(l.unitCost),
        subtotal: String(l.subtotal),
        taxAmount: String(l.taxAmount),
        lineTotal: String(l.lineTotal),
        accountId: l.accountId,
        accountLabel: accMap.get(l.accountId) ?? "—",
        taxCodeId: l.taxCodeId ?? "",
        taxCode: l.taxCodeId ? (taxMap.get(l.taxCodeId) ?? "—") : "—",
        taxRate: String(l.taxRate),
        branchId: l.branchId ?? "",
        costCenterId: l.costCenterId ?? "",
        receiptAllocations: (receiptLineAllocs[idx] ?? []).map((a) => ({
          id: a.id,
          purchaseReceiptLineId: a.purchaseReceiptLineId,
          billedQuantity: String(a.billedQuantity),
          unitCost: String(a.unitCost),
        })),
        orderAllocations: (orderLineAllocs[idx] ?? []).map((a) => ({
          id: a.id,
          purchaseOrderLineId: a.purchaseOrderLineId,
          billedQuantity: String(a.billedQuantity),
          unitCost: String(a.unitCost),
        })),
      })),
    paymentApplications: paymentApps.map((pa) => ({
      id: pa.id,
      vendorPaymentId: pa.vendorPaymentId,
      appliedAmount: String(pa.appliedAmount),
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