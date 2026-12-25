import { BigNumber } from "bignumber.js";
import { db } from "../../../src/prisma/db";

const ACTIVE_BILLED_STATUSES = new Set(["POSTED", "PARTIALLY_PAID", "PAID"]);
const VALID_RECEIPT_STATUSES = new Set(["POSTED"]);
const VALID_RETURN_STATUSES = new Set(["POSTED"]);

export type ProgressState = "NONE" | "PARTIAL" | "COMPLETED";
export type BillingState = "UNBILLED" | "PARTIALLY_BILLED" | "FULLY_BILLED";

export interface ReceiptLineProgress {
  purchaseReceiptLineId: string;
  purchaseReceiptId: string;
  purchaseOrderLineId: string;
  acceptedQuantity: string;
  returnedQuantity: string;
  billedQuantity: string;
  unbilledReceivedQuantity: string;
  billingProgressPct: string;
  billingState: BillingState;
}

export interface PurchaseOrderLineProgress {
  purchaseOrderLineId: string;
  purchaseOrderId: string;
  orderedQuantity: string;
  receivedQuantity: string;
  returnedQuantity: string;
  billedQuantity: string;
  unbilledReceivedQuantity: string;
  receivingProgressPct: string;
  billingProgressPct: string;
  receivingState: ProgressState;
  billingState: BillingState;
}

export interface PurchaseOrderProgressSummary {
  purchaseOrderId: string;
  orderedQuantity: string;
  receivedQuantity: string;
  returnedQuantity: string;
  billedQuantity: string;
  unbilledReceivedQuantity: string;
  receivingProgressPct: string;
  billingProgressPct: string;
  receivingState: ProgressState;
  billingState: BillingState;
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
  return BigNumber.min(
    new BigNumber(100),
    BigNumber.max(new BigNumber(0), pct),
  );
}

function toBillingState(billed: BigNumber, basis: BigNumber): BillingState {
  if (billed.lte(0)) return "UNBILLED";
  if (basis.gt(0) && billed.gte(basis)) return "FULLY_BILLED";
  return "PARTIALLY_BILLED";
}

function toProgressState(
  received: BigNumber,
  ordered: BigNumber,
): ProgressState {
  if (received.lte(0)) return "NONE";
  if (ordered.gt(0) && received.gte(ordered)) return "COMPLETED";
  return "PARTIAL";
}

export async function calculateProcurementProgress(
  tx: { orm: typeof db.orm },
  companyId: string,
  seedReceiptLineIds: string[],
): Promise<ProcurementSyncResult> {
  const q = tx.orm.public;
  const initialLineIds = Array.from(
    new Set(seedReceiptLineIds.filter(Boolean)),
  );
  if (!initialLineIds.length) {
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

  // 1. Expand ke seluruh receipt line yang berbagi PurchaseOrderLine agar PO multi-PR akurat
  const seedReceiptLines = await q.PurchaseReceiptLine.where((rl) =>
    rl.id.in(initialLineIds),
  ).all();
  const poLineIds = Array.from(
    new Set(
      seedReceiptLines.map((rl) => rl.purchaseOrderLineId).filter(Boolean),
    ),
  );

  const allReceiptLines = poLineIds.length
    ? await q.PurchaseReceiptLine.where((rl) =>
        rl.purchaseOrderLineId.in(poLineIds),
      ).all()
    : seedReceiptLines;

  const receiptLineIds = Array.from(
    new Set(allReceiptLines.map((rl) => rl.id)),
  );
  const receiptIds = Array.from(
    new Set(allReceiptLines.map((rl) => rl.purchaseReceiptId)),
  );

  const [receipts, poLines, returnLines, returns, allocs, billLines, bills] =
    await Promise.all([
      receiptIds.length
        ? q.PurchaseReceipt.where((r) => r.id.in(receiptIds)).all()
        : Promise.resolve([]),
      poLineIds.length
        ? q.PurchaseOrderLine.where((l) => l.id.in(poLineIds)).all()
        : Promise.resolve([]),
      receiptLineIds.length
        ? q.PurchaseReturnLine.where((rtl) =>
            rtl.purchaseReceiptLineId.in(receiptLineIds),
          ).all()
        : Promise.resolve([]),
      q.PurchaseReturn.where({ companyId }).all(),
      receiptLineIds.length
        ? q.ApBillLineReceiptAllocation.where((a) =>
            a.purchaseReceiptLineId.in(receiptLineIds),
          ).all()
        : Promise.resolve([]),
      q.ApBillLine.where({}).all(),
      q.ApBill.where({ companyId }).all(),
    ]);

  const receiptMap = new Map(receipts.map((r) => [r.id, r]));
  const returnMap = new Map(returns.map((rt) => [rt.id, rt]));
  const billMap = new Map(bills.map((b) => [b.id, b]));
  const billLineToBillId = new Map(billLines.map((l) => [l.id, l.apBillId]));

  // Return POSTED per receipt line (untuk informasi; tidak memotong billedQuantity secara langsung)
  const returnedByReceiptLine = new Map<string, BigNumber>();
  for (const rtl of returnLines) {
    const rt = returnMap.get(rtl.purchaseReturnId);
    if (!rt || !VALID_RETURN_STATUSES.has(rt.status)) continue;
    const prev =
      returnedByReceiptLine.get(rtl.purchaseReceiptLineId) ?? new BigNumber(0);
    returnedByReceiptLine.set(
      rtl.purchaseReceiptLineId,
      prev.plus(String(rtl.quantity)),
    );
  }

  // Active billed quantity per receipt line (hanya POSTED, PARTIALLY_PAID, PAID)
  const billedByReceiptLine = new Map<string, BigNumber>();
  for (const a of allocs) {
    const billId = billLineToBillId.get(a.apBillLineId);
    if (!billId) continue;
    const bill = billMap.get(billId);
    if (!bill || !ACTIVE_BILLED_STATUSES.has(bill.status)) continue;
    const prev =
      billedByReceiptLine.get(a.purchaseReceiptLineId) ?? new BigNumber(0);
    billedByReceiptLine.set(
      a.purchaseReceiptLineId,
      prev.plus(String(a.billedQuantity)),
    );
  }

  const receiptLineSummaries: ReceiptLineProgress[] = allReceiptLines.map(
    (rl) => {
      const pr = receiptMap.get(rl.purchaseReceiptId);
      const isPostedReceipt = pr
        ? VALID_RECEIPT_STATUSES.has(pr.status)
        : false;
      const accepted = isPostedReceipt
        ? new BigNumber(String(rl.acceptedQuantity))
        : new BigNumber(0);
      const returned = returnedByReceiptLine.get(rl.id) ?? new BigNumber(0);
      const billed = billedByReceiptLine.get(rl.id) ?? new BigNumber(0);
      const unbilled = BigNumber.max(new BigNumber(0), accepted.minus(billed));

      return {
        purchaseReceiptLineId: rl.id,
        purchaseReceiptId: rl.purchaseReceiptId,
        purchaseOrderLineId: rl.purchaseOrderLineId,
        acceptedQuantity: accepted.toString(),
        returnedQuantity: returned.toString(),
        billedQuantity: billed.toString(),
        unbilledReceivedQuantity: unbilled.toString(),
        billingProgressPct: toPct(billed, accepted).toString(),
        billingState: toBillingState(billed, accepted),
      };
    },
  );

  const receiptLineMap = new Map(
    receiptLineSummaries.map((s) => [s.purchaseReceiptLineId, s]),
  );

  // Agregasi per PurchaseOrderLine
  const poLineSummaries: PurchaseOrderLineProgress[] = poLines.map((pol) => {
    const relatedRls = allReceiptLines.filter(
      (rl) => rl.purchaseOrderLineId === pol.id,
    );
    let received = new BigNumber(0);
    let returned = new BigNumber(0);
    let billed = new BigNumber(0);

    for (const rl of relatedRls) {
      const s = receiptLineMap.get(rl.id);
      if (!s) continue;
      received = received.plus(s.acceptedQuantity);
      returned = returned.plus(s.returnedQuantity);
      billed = billed.plus(s.billedQuantity);
    }

    const ordered = new BigNumber(String(pol.quantity));
    const unbilled = BigNumber.max(new BigNumber(0), received.minus(billed));

    return {
      purchaseOrderLineId: pol.id,
      purchaseOrderId: pol.purchaseOrderId,
      orderedQuantity: ordered.toString(),
      receivedQuantity: received.toString(),
      returnedQuantity: returned.toString(),
      billedQuantity: billed.toString(),
      unbilledReceivedQuantity: unbilled.toString(),
      receivingProgressPct: toPct(received, ordered).toString(),
      billingProgressPct: toPct(billed, ordered).toString(),
      receivingState: toProgressState(received, ordered),
      billingState: toBillingState(billed, ordered),
    };
  });

  const purchaseOrderIds = Array.from(
    new Set(poLines.map((pol) => pol.purchaseOrderId)),
  );

  const orderSummaries: PurchaseOrderProgressSummary[] = purchaseOrderIds.map(
    (poId) => {
      const lines = poLineSummaries.filter((l) => l.purchaseOrderId === poId);
      const ordered = lines.reduce(
        (acc, l) => acc.plus(l.orderedQuantity),
        new BigNumber(0),
      );
      const received = lines.reduce(
        (acc, l) => acc.plus(l.receivedQuantity),
        new BigNumber(0),
      );
      const returned = lines.reduce(
        (acc, l) => acc.plus(l.returnedQuantity),
        new BigNumber(0),
      );
      const billed = lines.reduce(
        (acc, l) => acc.plus(l.billedQuantity),
        new BigNumber(0),
      );
      const unbilled = BigNumber.max(new BigNumber(0), received.minus(billed));

      return {
        purchaseOrderId: poId,
        orderedQuantity: ordered.toString(),
        receivedQuantity: received.toString(),
        returnedQuantity: returned.toString(),
        billedQuantity: billed.toString(),
        unbilledReceivedQuantity: unbilled.toString(),
        receivingProgressPct: toPct(received, ordered).toString(),
        billingProgressPct: toPct(billed, ordered).toString(),
        receivingState: toProgressState(received, ordered),
        billingState: toBillingState(billed, ordered),
      };
    },
  );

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

export async function syncProcurementProgressForReceiptLines(
  tx: { orm: typeof db.orm },
  companyId: string,
  seedReceiptLineIds: string[],
): Promise<ProcurementSyncResult> {
  const sortedIds = Array.from(
    new Set(seedReceiptLineIds.filter(Boolean)),
  ).sort();
  if (!sortedIds.length) {
    return calculateProcurementProgress(tx, companyId, []);
  }

  // Lock deterministik untuk mengurangi risiko deadlock pada concurrent posting/void
  await tx.orm.public.PurchaseReceiptLine.where((rl) => rl.id.in(sortedIds))
    .forUpdate()
    .all();

  return calculateProcurementProgress(tx, companyId, sortedIds);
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

    const isReceivingCompleted = summary.receivingState === "COMPLETED";
    const isBillingCompleted = summary.billingState === "FULLY_BILLED";

    if (
      opts.sourceEvent === "AP_BILL_POSTED" &&
      po.status === "RECEIVED" &&
      isReceivingCompleted &&
      isBillingCompleted
    ) {
      await q.PurchaseOrder.where({ id: po.id, companyId }).updateFirst({
        status: "CLOSED",
      });
      await q.AuditLog.create({
        userId: opts.actorUserId,
        action: "AUTO_CLOSE",
        module: "PROCUREMENT",
        entityName: "PurchaseOrder",
        entityId: po.id,
        description: `Auto-close PO ${po.orderNumber} setelah AP Bill POSTED (Receiving & Billing Completed)`,
        oldValues: { status: po.status },
        newValues: {
          status: "CLOSED",
          receivingProgressPct: summary.receivingProgressPct,
          billingProgressPct: summary.billingProgressPct,
        },
      });
      results.push({
        purchaseOrderId: po.id,
        previousStatus: po.status,
        nextStatus: "CLOSED",
        changed: true,
        reason: "Receiving COMPLETED & Billing FULLY_BILLED",
      });
      continue;
    }

    if (
      opts.sourceEvent === "AP_BILL_VOIDED" &&
      po.status === "CLOSED" &&
      isReceivingCompleted &&
      !isBillingCompleted
    ) {
      await q.PurchaseOrder.where({ id: po.id, companyId }).updateFirst({
        status: "RECEIVED",
      });
      await q.AuditLog.create({
        userId: opts.actorUserId,
        action: "REOPEN_RECEIVED",
        module: "PROCUREMENT",
        entityName: "PurchaseOrder",
        entityId: po.id,
        description: `Kembalikan PO ${po.orderNumber} ke RECEIVED setelah AP Bill VOIDED`,
        oldValues: { status: po.status },
        newValues: {
          status: "RECEIVED",
          receivingProgressPct: summary.receivingProgressPct,
          billingProgressPct: summary.billingProgressPct,
        },
      });
      results.push({
        purchaseOrderId: po.id,
        previousStatus: po.status,
        nextStatus: "RECEIVED",
        changed: true,
        reason: "AP Bill VOIDED & Billing tidak lagi FULLY_BILLED",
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
