import { BigNumber } from "bignumber.js";
import { db } from "../../../src/prisma/db";

const ACTIVE_BILLED_STATUSES = new Set(["POSTED", "PARTIALLY_PAID", "PAID"]);
const VALID_RECEIPT_STATUSES = new Set(["POSTED"]);
const VALID_RETURN_STATUSES = new Set(["POSTED"]);
const BILLABLE_PO_STATUSES = new Set([
  "APPROVED",
  "PARTIALLY_RECEIVED",
  "RECEIVED",
  "CLOSED",
]);

export type ProgressState = "NONE" | "PARTIAL" | "COMPLETED";
export type BillingState = "UNBILLED" | "PARTIALLY_BILLED" | "FULLY_BILLED";
export type LineKind = "STOCK" | "NON_STOCK";

export interface ReceiptLineProgress {
  purchaseReceiptLineId: string;
  purchaseReceiptId: string;
  purchaseOrderLineId: string;
  acceptedQuantity: string;
  returnedQuantity: string;
  netReceivedQuantity: string;
  billedQuantity: string;
  unbilledReceivedQuantity: string;
  billingProgressPct: string;
  billingState: BillingState;
}

export interface PurchaseOrderLineProgress {
  purchaseOrderLineId: string;
  purchaseOrderId: string;
  lineKind: LineKind;
  requiresReceipt: boolean;
  orderedQuantity: string;
  receivedQuantity: string;
  returnedQuantity: string;
  netReceivedQuantity: string;
  receiptBilledQuantity: string;
  orderBilledQuantity: string;
  billedQuantity: string;
  unbilledReceivedQuantity: string;
  receivingProgressPct: string;
  billingProgressPct: string;
  receivingState: ProgressState;
  billingState: BillingState;
  isComplete: boolean;
}

export interface PurchaseOrderProgressSummary {
  purchaseOrderId: string;
  hasStockLines: boolean;
  hasReceiptLines: boolean;
  orderedQuantity: string;
  receivedQuantity: string;
  returnedQuantity: string;
  netReceivedQuantity: string;
  billedQuantity: string;
  unbilledReceivedQuantity: string;
  receivingProgressPct: string;
  billingProgressPct: string;
  receivingState: ProgressState;
  billingState: BillingState;
  allLinesComplete: boolean;
}

export interface ProcurementSyncResult {
  receiptLineIds: string[];
  receiptIds: string[];
  purchaseOrderLineIds: string[];
  purchaseOrderIds: string[];
  receiptLines: ReceiptLineProgress[];
  orderLines: PurchaseOrderLineProgress[];
  orders: PurchaseOrderProgressSummary[];
}

function toPct(numerator: BigNumber, denominator: BigNumber): BigNumber {
  if (denominator.lte(0)) return new BigNumber(0);
  const pct = numerator
    .div(denominator)
    .times(100)
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
  return BigNumber.min(new BigNumber(100), BigNumber.max(new BigNumber(0), pct));
}

function toBillingState(billed: BigNumber, basis: BigNumber): BillingState {
  if (billed.lte(0)) return "UNBILLED";
  if (basis.gt(0) && billed.gte(basis)) return "FULLY_BILLED";
  return "PARTIALLY_BILLED";
}

function toProgressState(received: BigNumber, ordered: BigNumber): ProgressState {
  if (received.lte(0)) return "NONE";
  if (ordered.gt(0) && received.gte(ordered)) return "COMPLETED";
  return "PARTIAL";
}

export async function calculateProcurementProgress(
  tx: { orm: typeof db.orm },
  companyId: string,
  seedReceiptLineIds: string[],
  seedOrderLineIds: string[] = [],
): Promise<ProcurementSyncResult> {
  const q = tx.orm.public;
  const initialReceiptLineIds = Array.from(new Set(seedReceiptLineIds.filter(Boolean)));
  const initialOrderLineIds = Array.from(new Set(seedOrderLineIds.filter(Boolean)));

  if (!initialReceiptLineIds.length && !initialOrderLineIds.length) {
    return {
      receiptLineIds: [],
      receiptIds: [],
      purchaseOrderLineIds: [],
      purchaseOrderIds: [],
      receiptLines: [],
      orderLines: [],
      orders: [],
    };
  }

  const seedReceiptLines = initialReceiptLineIds.length
    ? await q.PurchaseReceiptLine.where((rl) => rl.id.in(initialReceiptLineIds)).all()
    : [];

  const seedPoLineIds = Array.from(
    new Set([
      ...seedReceiptLines.map((rl) => rl.purchaseOrderLineId).filter(Boolean),
      ...initialOrderLineIds,
    ]),
  );

  const seedPoLines = seedPoLineIds.length
    ? await q.PurchaseOrderLine.where((l) => l.id.in(seedPoLineIds)).all()
    : [];

  const purchaseOrderIds = Array.from(new Set(seedPoLines.map((pol) => pol.purchaseOrderId)));

  const allPoLines = purchaseOrderIds.length
    ? await q.PurchaseOrderLine.where((l) => l.purchaseOrderId.in(purchaseOrderIds)).all()
    : seedPoLines;

  const poLineIds = Array.from(new Set(allPoLines.map((l) => l.id)));

  const allReceiptLines = poLineIds.length
    ? await q.PurchaseReceiptLine.where((rl) => rl.purchaseOrderLineId.in(poLineIds)).all()
    : [];

  const receiptLineIds = Array.from(new Set(allReceiptLines.map((rl) => rl.id)));
  const receiptIds = Array.from(new Set(allReceiptLines.map((rl) => rl.purchaseReceiptId)));

  const itemIds = Array.from(
    new Set(allPoLines.map((l) => l.inventoryItemId).filter((v): v is string => Boolean(v))),
  );

  const [
    receipts,
    items,
    itemClasses,
    returnLines,
    returns,
    receiptAllocs,
    orderAllocs,
    billLines,
    bills,
  ] = await Promise.all([
    receiptIds.length
      ? q.PurchaseReceipt.where((r) => r.id.in(receiptIds)).all()
      : Promise.resolve([]),
    itemIds.length
      ? q.InventoryItem.where((it) => it.id.in(itemIds)).all()
      : Promise.resolve([]),
    q.ItemClass.where({}).all(),
    receiptLineIds.length
      ? q.PurchaseReturnLine.where((rtl) => rtl.purchaseReceiptLineId.in(receiptLineIds)).all()
      : Promise.resolve([]),
    q.PurchaseReturn.where({ companyId }).all(),
    receiptLineIds.length
      ? q.ApBillLineReceiptAllocation.where((a) =>
          a.purchaseReceiptLineId.in(receiptLineIds),
        ).all()
      : Promise.resolve([]),
    poLineIds.length
      ? q.ApBillLineOrderAllocation.where((a) => a.purchaseOrderLineId.in(poLineIds)).all()
      : Promise.resolve([]),
    q.ApBillLine.where({}).all(),
    q.ApBill.where({ companyId }).all(),
  ]);

  const receiptMap = new Map(receipts.map((r) => [r.id, r]));
  const itemMap = new Map(items.map((it) => [it.id, it]));
  const classMap = new Map(itemClasses.map((ic) => [ic.id, ic]));
  const returnMap = new Map(returns.map((rt) => [rt.id, rt]));
  const billMap = new Map(bills.map((b) => [b.id, b]));
  const billLineToBillId = new Map(billLines.map((l) => [l.id, l.apBillId]));

  const resolveLineKind = (inventoryItemId: string | null): LineKind => {
    if (!inventoryItemId) return "NON_STOCK";
    const item = itemMap.get(inventoryItemId);
    if (!item) return "NON_STOCK";
    const effectiveType = item.itemTypeOverride ?? classMap.get(item.itemClassId)?.itemType;
    return effectiveType === "STOCK" ? "STOCK" : "NON_STOCK";
  };

  const resolveRequiresReceipt = (
    pol: (typeof allPoLines)[number],
    lineKind: LineKind,
  ): boolean => {
    if (typeof pol.requiresReceipt === "boolean") return pol.requiresReceipt;
    if (pol.inventoryItemId) {
      const item = itemMap.get(pol.inventoryItemId);
      if (item && typeof item.requiresReceiptOverride === "boolean") {
        return item.requiresReceiptOverride;
      }
      const cls = item ? classMap.get(item.itemClassId) : undefined;
      if (cls && typeof cls.requiresReceiptByDefault === "boolean") {
        return cls.requiresReceiptByDefault;
      }
    }
    return lineKind === "STOCK";
  };

  const returnedByReceiptLine = new Map<string, BigNumber>();
  for (const rtl of returnLines) {
    const rt = returnMap.get(rtl.purchaseReturnId);
    if (!rt || !VALID_RETURN_STATUSES.has(rt.status)) continue;
    const prev = returnedByReceiptLine.get(rtl.purchaseReceiptLineId) ?? new BigNumber(0);
    returnedByReceiptLine.set(rtl.purchaseReceiptLineId, prev.plus(String(rtl.quantity)));
  }

  const billedByReceiptLine = new Map<string, BigNumber>();
  for (const a of receiptAllocs) {
    const billId = billLineToBillId.get(a.apBillLineId);
    if (!billId) continue;
    const bill = billMap.get(billId);
    if (!bill || !ACTIVE_BILLED_STATUSES.has(bill.status)) continue;
    const prev = billedByReceiptLine.get(a.purchaseReceiptLineId) ?? new BigNumber(0);
    billedByReceiptLine.set(a.purchaseReceiptLineId, prev.plus(String(a.billedQuantity)));
  }

  const billedByOrderLine = new Map<string, BigNumber>();
  for (const a of orderAllocs) {
    const billId = billLineToBillId.get(a.apBillLineId);
    if (!billId) continue;
    const bill = billMap.get(billId);
    if (!bill || !ACTIVE_BILLED_STATUSES.has(bill.status)) continue;
    const prev = billedByOrderLine.get(a.purchaseOrderLineId) ?? new BigNumber(0);
    billedByOrderLine.set(a.purchaseOrderLineId, prev.plus(String(a.billedQuantity)));
  }

  const receiptLineSummaries: ReceiptLineProgress[] = allReceiptLines.map((rl) => {
    const pr = receiptMap.get(rl.purchaseReceiptId);
    const isPostedReceipt = pr ? VALID_RECEIPT_STATUSES.has(pr.status) : false;
    const accepted = isPostedReceipt
      ? new BigNumber(String(rl.acceptedQuantity))
      : new BigNumber(0);
    const returned = returnedByReceiptLine.get(rl.id) ?? new BigNumber(0);
    const netReceived = BigNumber.max(new BigNumber(0), accepted.minus(returned));
    const billed = billedByReceiptLine.get(rl.id) ?? new BigNumber(0);
    const unbilled = BigNumber.max(new BigNumber(0), netReceived.minus(billed));

    return {
      purchaseReceiptLineId: rl.id,
      purchaseReceiptId: rl.purchaseReceiptId,
      purchaseOrderLineId: rl.purchaseOrderLineId,
      acceptedQuantity: accepted.toString(),
      returnedQuantity: returned.toString(),
      netReceivedQuantity: netReceived.toString(),
      billedQuantity: billed.toString(),
      unbilledReceivedQuantity: unbilled.toString(),
      billingProgressPct: toPct(billed, netReceived).toString(),
      billingState: toBillingState(billed, netReceived),
    };
  });

  const receiptLineMap = new Map(
    receiptLineSummaries.map((s) => [s.purchaseReceiptLineId, s]),
  );

  const poLineSummaries: PurchaseOrderLineProgress[] = allPoLines.map((pol) => {
    const lineKind = resolveLineKind(pol.inventoryItemId ?? null);
    const requiresReceipt = resolveRequiresReceipt(pol, lineKind);
    const ordered = new BigNumber(String(pol.quantity));

    const relatedRls = allReceiptLines.filter((rl) => rl.purchaseOrderLineId === pol.id);
    let received = new BigNumber(0);
    let returned = new BigNumber(0);
    let receiptBilled = new BigNumber(0);

    for (const rl of relatedRls) {
      const s = receiptLineMap.get(rl.id);
      if (!s) continue;
      received = received.plus(s.acceptedQuantity);
      returned = returned.plus(s.returnedQuantity);
      receiptBilled = receiptBilled.plus(s.billedQuantity);
    }

    const orderBilled = billedByOrderLine.get(pol.id) ?? new BigNumber(0);
    const isCancelledLine = pol.status === "CANCELLED";

    if (requiresReceipt) {
      const netReceived = BigNumber.max(new BigNumber(0), received.minus(returned));
      const billingBasis = BigNumber.max(new BigNumber(0), ordered.minus(returned));
      const unbilled = BigNumber.max(new BigNumber(0), netReceived.minus(receiptBilled));
      const receivingState = toProgressState(received, ordered);
      const billingState = toBillingState(receiptBilled, billingBasis);
      const isComplete =
        isCancelledLine ||
        (ordered.gt(0) && received.gte(ordered) && receiptBilled.gte(netReceived));

      return {
        purchaseOrderLineId: pol.id,
        purchaseOrderId: pol.purchaseOrderId,
        lineKind,
        requiresReceipt,
        orderedQuantity: ordered.toString(),
        receivedQuantity: received.toString(),
        returnedQuantity: returned.toString(),
        netReceivedQuantity: netReceived.toString(),
        receiptBilledQuantity: receiptBilled.toString(),
        orderBilledQuantity: "0",
        billedQuantity: receiptBilled.toString(),
        unbilledReceivedQuantity: unbilled.toString(),
        receivingProgressPct: toPct(received, ordered).toString(),
        billingProgressPct: toPct(receiptBilled, billingBasis).toString(),
        receivingState,
        billingState,
        isComplete,
      };
    }

    const billingState = toBillingState(orderBilled, ordered);
    const isComplete = isCancelledLine || (ordered.gt(0) && orderBilled.gte(ordered));

    return {
      purchaseOrderLineId: pol.id,
      purchaseOrderId: pol.purchaseOrderId,
      lineKind,
      requiresReceipt,
      orderedQuantity: ordered.toString(),
      receivedQuantity: "0",
      returnedQuantity: "0",
      netReceivedQuantity: "0",
      receiptBilledQuantity: "0",
      orderBilledQuantity: orderBilled.toString(),
      billedQuantity: orderBilled.toString(),
      unbilledReceivedQuantity: BigNumber.max(new BigNumber(0), ordered.minus(orderBilled)).toString(),
      receivingProgressPct: "0",
      billingProgressPct: toPct(orderBilled, ordered).toString(),
      receivingState: "NONE",
      billingState,
      isComplete,
    };
  });

  const orderSummaries: PurchaseOrderProgressSummary[] = purchaseOrderIds.map((poId) => {
    const lines = poLineSummaries.filter((l) => l.purchaseOrderId === poId);
    const stockLines = lines.filter((l) => l.lineKind === "STOCK");
    const receiptLinesForPo = lines.filter((l) => l.requiresReceipt);
    const hasStockLines = stockLines.length > 0;
    const hasReceiptLines = receiptLinesForPo.length > 0;

    const ordered = lines.reduce((acc, l) => acc.plus(l.orderedQuantity), new BigNumber(0));
    const received = receiptLinesForPo.reduce(
      (acc, l) => acc.plus(l.receivedQuantity),
      new BigNumber(0),
    );
    const returned = receiptLinesForPo.reduce(
      (acc, l) => acc.plus(l.returnedQuantity),
      new BigNumber(0),
    );
    const netReceived = BigNumber.max(new BigNumber(0), received.minus(returned));
    const billed = lines.reduce((acc, l) => acc.plus(l.billedQuantity), new BigNumber(0));
    const unbilled = lines.reduce(
      (acc, l) => acc.plus(l.unbilledReceivedQuantity),
      new BigNumber(0),
    );

    const receiptOrdered = receiptLinesForPo.reduce(
      (acc, l) => acc.plus(l.orderedQuantity),
      new BigNumber(0),
    );
    const billingBasis = BigNumber.max(new BigNumber(0), ordered.minus(returned));

    const receivingState: ProgressState = hasReceiptLines
      ? toProgressState(received, receiptOrdered)
      : "NONE";
    const billingState = toBillingState(billed, billingBasis);
    const allLinesComplete = lines.length > 0 && lines.every((l) => l.isComplete);

    return {
      purchaseOrderId: poId,
      hasStockLines,
      hasReceiptLines,
      orderedQuantity: ordered.toString(),
      receivedQuantity: received.toString(),
      returnedQuantity: returned.toString(),
      netReceivedQuantity: netReceived.toString(),
      billedQuantity: billed.toString(),
      unbilledReceivedQuantity: unbilled.toString(),
      receivingProgressPct: hasReceiptLines ? toPct(received, receiptOrdered).toString() : "0",
      billingProgressPct: toPct(billed, billingBasis).toString(),
      receivingState,
      billingState,
      allLinesComplete,
    };
  });

  return {
    receiptLineIds,
    receiptIds,
    purchaseOrderLineIds: poLineIds,
    purchaseOrderIds,
    receiptLines: receiptLineSummaries,
    orderLines: poLineSummaries,
    orders: orderSummaries,
  };
}

export async function syncProcurementProgressForAllocations(
  tx: { orm: typeof db.orm },
  companyId: string,
  seedReceiptLineIds: string[],
  seedOrderLineIds: string[] = [],
): Promise<ProcurementSyncResult> {
  const sortedReceiptIds = Array.from(new Set(seedReceiptLineIds.filter(Boolean))).sort();
  const sortedOrderLineIds = Array.from(new Set(seedOrderLineIds.filter(Boolean))).sort();

  if (!sortedReceiptIds.length && !sortedOrderLineIds.length) {
    return calculateProcurementProgress(tx, companyId, [], []);
  }

  if (sortedReceiptIds.length) {
    await tx.orm.public.PurchaseReceiptLine.where((rl) => rl.id.in(sortedReceiptIds))
      .forUpdate()
      .all();
  }
  if (sortedOrderLineIds.length) {
    await tx.orm.public.PurchaseOrderLine.where((pol) => pol.id.in(sortedOrderLineIds))
      .forUpdate()
      .all();
  }

  return calculateProcurementProgress(tx, companyId, sortedReceiptIds, sortedOrderLineIds);
}

export async function syncProcurementProgressForReceiptLines(
  tx: { orm: typeof db.orm },
  companyId: string,
  seedReceiptLineIds: string[],
): Promise<ProcurementSyncResult> {
  return syncProcurementProgressForAllocations(tx, companyId, seedReceiptLineIds, []);
}

export interface PurchaseOrderAutoCloseResult {
  purchaseOrderId: string;
  previousStatus: string;
  nextStatus: string;
  changed: boolean;
  reason: string;
}

export async function evaluatePurchaseOrderClosure(
  tx: { orm: typeof db.orm },
  companyId: string,
  syncResult: ProcurementSyncResult,
  opts: {
    actorUserId: string;
    sourceEvent: "AP_BILL_POSTED" | "AP_BILL_VOIDED";
  },
): Promise<PurchaseOrderAutoCloseResult[]> {
  const q = tx.orm.public;
  const results: PurchaseOrderAutoCloseResult[] = [];

  for (const summary of syncResult.orders) {
    const po = await q.PurchaseOrder.where({
      id: summary.purchaseOrderId,
      companyId,
    })
      .forUpdate()
      .first();
    if (!po) continue;

    if (po.status === "CANCELLED") {
      results.push({
        purchaseOrderId: po.id,
        previousStatus: po.status,
        nextStatus: po.status,
        changed: false,
        reason: "PO sudah CANCELLED",
      });
      continue;
    }

    const closureMode = po.closureMode ?? "AUTOMATIC";
    if (closureMode !== "AUTOMATIC") {
      results.push({
        purchaseOrderId: po.id,
        previousStatus: po.status,
        nextStatus: po.status,
        changed: false,
        reason: "PO menggunakan closureMode MANUAL",
      });
      continue;
    }

    if (
      opts.sourceEvent === "AP_BILL_POSTED" &&
      BILLABLE_PO_STATUSES.has(po.status) &&
      po.status !== "CLOSED" &&
      summary.allLinesComplete
    ) {
      const now = new Date();
      await q.PurchaseOrder.where({ id: po.id, companyId }).updateFirst({
        status: "CLOSED",
        closedAt: now,
        closedById: opts.actorUserId,
      });
      await q.AuditLog.create({
        userId: opts.actorUserId,
        action: "AUTO_CLOSE",
        module: "PROCUREMENT",
        entityName: "PurchaseOrder",
        entityId: po.id,
        description: `Auto-close PO ${po.orderNumber} setelah AP Bill POSTED`,
        oldValues: { status: po.status },
        newValues: {
          status: "CLOSED",
          closedAt: now.toISOString(),
          closedById: opts.actorUserId,
          hasReceiptLines: summary.hasReceiptLines,
          receivingProgressPct: summary.receivingProgressPct,
          billingProgressPct: summary.billingProgressPct,
        },
      });
      results.push({
        purchaseOrderId: po.id,
        previousStatus: po.status,
        nextStatus: "CLOSED",
        changed: true,
        reason: "Semua baris PO memenuhi syarat penyelesaian",
      });
      continue;
    }

    if (
      opts.sourceEvent === "AP_BILL_VOIDED" &&
      po.status === "CLOSED" &&
      !summary.allLinesComplete
    ) {
      const reopenStatus =
        summary.hasReceiptLines && summary.receivingState === "COMPLETED"
          ? "RECEIVED"
          : "APPROVED";

      await q.PurchaseOrder.where({ id: po.id, companyId }).updateFirst({
        status: reopenStatus,
        closedAt: null,
        closedById: null,
      });
      await q.AuditLog.create({
        userId: opts.actorUserId,
        action: reopenStatus === "RECEIVED" ? "REOPEN_RECEIVED" : "REOPEN_APPROVED",
        module: "PROCUREMENT",
        entityName: "PurchaseOrder",
        entityId: po.id,
        description: `Kembalikan PO ${po.orderNumber} ke ${reopenStatus} setelah AP Bill VOIDED`,
        oldValues: { status: po.status },
        newValues: {
          status: reopenStatus,
          closedAt: null,
          closedById: null,
          hasReceiptLines: summary.hasReceiptLines,
          receivingProgressPct: summary.receivingProgressPct,
          billingProgressPct: summary.billingProgressPct,
        },
      });
      results.push({
        purchaseOrderId: po.id,
        previousStatus: po.status,
        nextStatus: reopenStatus,
        changed: true,
        reason: `AP Bill VOIDED & billing belum lengkap -> ${reopenStatus}`,
      });
      continue;
    }

    results.push({
      purchaseOrderId: po.id,
      previousStatus: po.status,
      nextStatus: po.status,
      changed: false,
      reason: "Syarat transisi tidak terpenuhi",
    });
  }

  return results;
}