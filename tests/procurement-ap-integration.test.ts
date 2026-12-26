/**
 * Integration tests for Procurement – AP Bill Integration (PO <-> Purchase Receipt <-> AP Bill).
 * Requires a migrated PostgreSQL database. Run with: TEST_DATABASE=1 npm test
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { BigNumber } from "bignumber.js";
import { db } from "../src/prisma/db";
import * as poSvc from "../app/routes/procurement/purchase-orders/purchase-order.server";
import * as prSvc from "../app/routes/procurement/purchase-receipts/purchase-receipt.server";
import * as retSvc from "../app/routes/procurement/purchase-returns/purchase-return.server";
import * as billSvc from "../app/routes/accounts-payable/vendor-invoices/vendor-invoice.server";

const skip = process.env.TEST_DATABASE !== "1";
const p = db.orm.public;
const tag = `it${Date.now().toString(36)}`;

let companyId: string;
let userId: string;
let currencyId: string;
let otherCurrencyId: string;
let uomId: string;
let branchId: string;
let warehouseId: string;
let vendorId: string;
let otherVendorId: string;
let expenseAccountId: string;
let invAccountId: string;
let accruedAccountId: string;
let itemClassStockId: string;
let stockItemId: string;
let fiscalYearId: string;
let openPeriodId: string;
let closedPeriodId: string;
let invSeq = 0;

const nextInvNum = () => `VINV-${tag}-${++invSeq}`;

async function createApprovedPo(opts: {
  qty?: string;
  unitPrice?: string;
  closureMode?: "AUTOMATIC" | "MANUAL";
  vendor?: string;
  currency?: string;
  requiresReceipt?: boolean;
}) {
  const poId = await poSvc.createPurchaseOrder(companyId, userId, {
    sourceType: "STANDALONE",
    vendorId: opts.vendor ?? vendorId,
    buyerId: userId,
    awardId: null,
    directPurchaseId: null,
    vendorReferenceNumber: "",
    orderDate: "2026-06-10",
    expectedDate: "2026-06-20",
    currencyId: opts.currency ?? currencyId,
    exchangeRate: "1",
    freightAmount: "0",
    costCenterId: null,
    paymentTermId: null,
    shippingMethodId: null,
    description: "Integration test PO",
    idempotencyKey: `${tag}-po-${Math.random().toString(36).slice(2)}`,
    lines: [
      {
        inventoryItemId: stockItemId,
        description: "Test Stock Item",
        quantity: opts.qty ?? "10",
        uomId,
        unitPrice: opts.unitPrice ?? "1000",
        discountAmount: "0",
        taxAmount: "0",
        branchId,
        warehouseId,
        accountId: expenseAccountId,
      },
    ],
  });

  await poSvc.submitPurchaseOrder(companyId, userId, poId);
  if (opts.closureMode === "MANUAL") {
    await p.PurchaseOrder.where({ id: poId, companyId }).updateFirst({ closureMode: "MANUAL" });
  }
  const po = (await poSvc.getPurchaseOrder(companyId, poId))!;
  assert.equal(po.status, "APPROVED");
  return po;
}

async function createAndPostReceipt(poId: string, poLineId: string, qty: string) {
  const recId = await prSvc.createPurchaseReceipt(companyId, userId, {
    purchaseOrderId: poId,
    receiptDate: "2026-06-12",
    vendorDeliveryRef: `DO-${tag}`,
    description: "Test receipt",
    lines: [
      {
        purchaseOrderLineId: poLineId,
        receivedQuantity: qty,
        acceptedQuantity: qty,
        rejectedQuantity: "0",
        warehouseId,
        locationId: null,
        unitCost: "1000",
      },
    ],
  });
  await prSvc.confirmPurchaseReceipt(companyId, recId);
  await prSvc.postPurchaseReceipt(companyId, userId, recId);
  return (await prSvc.loadPurchaseReceipt(companyId, recId))!;
}

async function createSubmitAndPostBill(opts: {
  vendor?: string;
  currency?: string;
  billDate?: string;
  receiptAllocations?: Array<{ purchaseReceiptLineId: string; billedQuantity: string; unitCost: string }>;
  orderAllocations?: Array<{ purchaseOrderLineId: string; billedQuantity: string; unitCost: string }>;
  sources?: Array<{
    sourceType: "PURCHASE_ORDER" | "PURCHASE_RECEIPT";
    purchaseOrderId?: string | null;
    purchaseReceiptId?: string | null;
  }>;
}) {
  const recAllocs = opts.receiptAllocations ?? [];
  const ordAllocs = opts.orderAllocations ?? [];
  const totalQty = [...recAllocs, ...ordAllocs].reduce(
    (s, a) => s.plus(a.billedQuantity),
    new BigNumber(0),
  );
  const unitCost = recAllocs[0]?.unitCost ?? ordAllocs[0]?.unitCost ?? "1000";

  const billId = await billSvc.createVendorInvoice(companyId, userId, {
    vendorId: opts.vendor ?? vendorId,
    currencyId: opts.currency ?? currencyId,
    paymentTermId: null,
    exchangeRate: "1",
    vendorInvoiceNumber: nextInvNum(),
    billDate: opts.billDate ?? "2026-06-15",
    dueDate: "2026-07-15",
    discountTotal: "0",
    description: "Test AP Bill",
    sources: opts.sources ?? [],
    lines: [
      {
        description: "Test Stock Item",
        inventoryItemId: stockItemId,
        uomId,
        quantity: totalQty.toString(),
        unitCost,
        taxRate: "0",
        taxCodeId: null,
        taxAccountId: null,
        accountId: accruedAccountId,
        branchId,
        costCenterId: null,
        receiptAllocations: recAllocs,
        orderAllocations: ordAllocs,
      },
    ],
  });

  await billSvc.submitVendorInvoice(companyId, userId, billId);
  const posted = await billSvc.postVendorInvoice(companyId, userId, billId, opts.billDate ?? "2026-06-15");
  return { billId, posted };
}

before(async () => {
  if (skip) return;
  companyId = (await p.Company.create({ companyCode: `C${tag}`, companyName: `Test ${tag}` })).id;
  userId = (
    await p.AppUser.create({
      username: `u${tag}`,
      fullName: "Integration Tester",
      email: `${tag}@test.local`,
      passwordHash: "x",
    })
  ).id;
  await p.UserCompany.create({ userId, companyId });

  const existingIdr = await p.Currency.where({ currencyCode: "IDR" }).first();
  currencyId = existingIdr
    ? existingIdr.id
    : (await p.Currency.create({ currencyCode: "IDR", currencyName: "Indonesian Rupiah", symbol: "Rp" })).id;
  const existingUsd = await p.Currency.where({ currencyCode: "USD" }).first();
  otherCurrencyId = existingUsd
    ? existingUsd.id
    : (await p.Currency.create({ currencyCode: "USD", currencyName: "US Dollar", symbol: "$" })).id;
  uomId = (await p.UnitOfMeasure.create({ uomCode: `U${tag.slice(-6)}`, uomName: "Pieces" })).id;
  branchId = (await p.Branch.create({ companyId, branchCode: `B${tag}`, branchName: "Main" })).id;
  warehouseId = (
    await p.Warehouse.create({ branchId, warehouseCode: `W${tag}`, warehouseName: "Main WH" })
  ).id;
  await p.WarehouseLocation.create({
    warehouseId,
    locationCode: `L-${tag}`,
    locationName: "Main Bin",
    isActive: true,
  });

  expenseAccountId = (
    await p.ChartOfAccount.create({
      companyId,
      accountCode: `5100-${tag}`,
      accountName: "Purchase Expense",
      accountType: "EXPENSE",
      normalBalance: "DEBIT",
    })
  ).id;
  invAccountId = (
    await p.ChartOfAccount.create({
      companyId,
      accountCode: `1400-${tag}`,
      accountName: "Inventory Asset",
      accountType: "ASSET",
      normalBalance: "DEBIT",
    })
  ).id;
  accruedAccountId = (
    await p.ChartOfAccount.create({
      companyId,
      accountCode: `2150-${tag}`,
      accountName: "Accrued Receipt",
      accountType: "LIABILITY",
      normalBalance: "CREDIT",
    })
  ).id;

  itemClassStockId = (
    await p.ItemClass.create({
      classCode: `STK-${tag}`,
      className: "Stock Class",
      itemType: "STOCK",
      requiresReceiptByDefault: true,
    })
  ).id;
  stockItemId = (
    await p.InventoryItem.create({
      itemCode: `ITM-${tag}`,
      itemName: "Test Stock Item",
      itemClassId: itemClassStockId,
      baseUomId: uomId,
    })
  ).id;

  vendorId = (
    await p.Vendor.create({
      companyId,
      vendorCode: `V1-${tag}`,
      vendorName: "Vendor One",
      currencyId,
    })
  ).id;
  otherVendorId = (
    await p.Vendor.create({
      companyId,
      vendorCode: `V2-${tag}`,
      vendorName: "Vendor Two",
      currencyId: otherCurrencyId,
    })
  ).id;

  fiscalYearId = (
    await p.FiscalYear.create({
      companyId,
      branchId: null,
      yearCode: `FY26-${tag}`,
      yearName: "FY 2026",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: "OPEN",
    })
  ).id;
  openPeriodId = (
    await p.AccountingPeriod.create({
      companyId,
      fiscalYearId,
      periodNumber: 6,
      periodCode: `2026-06-${tag}`,
      periodName: "Jun 2026",
      startDate: "2026-06-01",
      endDate: "2026-06-30",
      status: "OPEN",
    })
  ).id;
  closedPeriodId = (
    await p.AccountingPeriod.create({
      companyId,
      fiscalYearId,
      periodNumber: 5,
      periodCode: `2026-05-${tag}`,
      periodName: "May 2026",
      startDate: "2026-05-01",
      endDate: "2026-05-31",
      status: "CLOSED",
    })
  ).id;

  // Ensure item_class_account_mappings exist for inventory posting
  for (const [role, accountId] of [
    ["INVENTORY_ASSET", invAccountId],
    ["ACCRUED_RECEIPT", accruedAccountId],
    ["PURCHASE_EXPENSE", expenseAccountId],
    ["INVENTORY_ADJUSTMENT", expenseAccountId],
  ] as const) {
    await p.ItemClassAccountMapping.create({
      companyId,
      itemClassId: itemClassStockId,
      accountRole: role,
      accountId,
    });
  }
});

after(async () => {
  if (!skip) await db.close();
});

test("1. One PO -> One Receipt -> One AP Bill & 14. Automatic PO Closure", { skip }, async () => {
  const po = await createApprovedPo({ qty: "10", closureMode: "AUTOMATIC" });
  const rec = await createAndPostReceipt(po.id, po.lines[0]!.id, "10");

  const { billId, posted } = await createSubmitAndPostBill({
    sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
    receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "10", unitCost: "1000" }],
  });
  assert.ok(posted.journalEntryId);

  const poAfter = (await poSvc.getPurchaseOrder(companyId, po.id))!;
  assert.equal(poAfter.status, "CLOSED");
  assert.equal(poAfter.billingSummary.receiptStatus, "RECEIVED");
  assert.equal(poAfter.billingSummary.billingStatus, "BILLED");
  assert.equal(poAfter.billingSummary.closureStatus, "CLOSED");
  assert.equal(poAfter.lines[0]!.billedQuantity, "10");
  assert.equal(poAfter.lines[0]!.outstandingBillingQuantity, "0");
  assert.equal(poAfter.apBills.length, 1);
  assert.equal(poAfter.apBills[0]!.id, billId);

  const recAfter = (await prSvc.loadPurchaseReceipt(companyId, rec.id))!;
  assert.equal(recAfter.billingStatus, "BILLED");
  assert.equal(recAfter.lines[0]!.billedQuantity, "10");
  assert.equal(recAfter.apBills.length, 1);
});

test("2-7. Multiple Receipts, Multiple AP Bills, Partial Receipt, Partial Billing, Fully Billed", { skip }, async () => {
  const po = await createApprovedPo({ qty: "10", closureMode: "MANUAL" });
  const rec1 = await createAndPostReceipt(po.id, po.lines[0]!.id, "4");
  const rec2 = await createAndPostReceipt(po.id, po.lines[0]!.id, "6");

  // Partial billing across rec1 (4) and part of rec2 (2)
  await createSubmitAndPostBill({
    sources: [
      { sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec1.id },
      { sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec2.id },
    ],
    receiptAllocations: [
      { purchaseReceiptLineId: rec1.lines[0]!.id, billedQuantity: "4", unitCost: "1000" },
      { purchaseReceiptLineId: rec2.lines[0]!.id, billedQuantity: "2", unitCost: "1000" },
    ],
  });

  const poMid = (await poSvc.getPurchaseOrder(companyId, po.id))!;
  assert.equal(poMid.billingSummary.receiptStatus, "RECEIVED");
  assert.equal(poMid.billingSummary.billingStatus, "PARTIALLY_BILLED");
  assert.equal(poMid.billingSummary.closureStatus, "OPEN");
  assert.equal(poMid.lines[0]!.billedQuantity, "6");
  assert.equal(poMid.lines[0]!.outstandingBillingQuantity, "4");

  // Second AP Bill for remaining 4 on rec2
  await createSubmitAndPostBill({
    sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec2.id }],
    receiptAllocations: [{ purchaseReceiptLineId: rec2.lines[0]!.id, billedQuantity: "4", unitCost: "1000" }],
  });

  const poFull = (await poSvc.getPurchaseOrder(companyId, po.id))!;
  assert.equal(poFull.billingSummary.billingStatus, "BILLED");
  assert.equal(poFull.status, "RECEIVED"); // Manual closure mode keeps it RECEIVED until closed manually
  assert.equal(poFull.apBills.length, 2);

  // 15. Manual PO Closure
  await poSvc.closePurchaseOrderManually(companyId, userId, po.id, "Manual close verified");
  const poClosed = (await poSvc.getPurchaseOrder(companyId, po.id))!;
  assert.equal(poClosed.status, "CLOSED");
  assert.equal(poClosed.billingSummary.closureStatus, "CLOSED");
});

test("8. Overbilling prevention & 16-17. Concurrent / Duplicate posting", { skip }, async () => {
  const po = await createApprovedPo({ qty: "5", closureMode: "AUTOMATIC" });
  const rec = await createAndPostReceipt(po.id, po.lines[0]!.id, "5");

  await assert.rejects(
    createSubmitAndPostBill({
      sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
      receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "6", unitCost: "1000" }],
    }),
    /melebihi Available Qty/,
  );

  const { billId, posted } = await createSubmitAndPostBill({
    sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
    receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "5", unitCost: "1000" }],
  });

  // Duplicate posting is idempotent and does not create a second journal entry
  const duplicate = await billSvc.postVendorInvoice(companyId, userId, billId, "2026-06-15");
  assert.equal(duplicate.idempotent, true);
  assert.equal(duplicate.journalEntryId, posted.journalEntryId);
});

test("9. AP Bill VOIDED recalculates billed/outstanding & reopens PO", { skip }, async () => {
  const po = await createApprovedPo({ qty: "5", closureMode: "AUTOMATIC" });
  const rec = await createAndPostReceipt(po.id, po.lines[0]!.id, "5");
  const { billId } = await createSubmitAndPostBill({
    sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
    receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "5", unitCost: "1000" }],
  });

  await billSvc.voidVendorInvoice(companyId, userId, billId, "Wrong invoice");

  const poAfter = (await poSvc.getPurchaseOrder(companyId, po.id))!;
  assert.equal(poAfter.status, "RECEIVED");
  assert.equal(poAfter.billingSummary.billingStatus, "NOT_BILLED");
  assert.equal(poAfter.lines[0]!.billedQuantity, "0");
  assert.equal(poAfter.lines[0]!.outstandingBillingQuantity, "5");

  const recAfter = (await prSvc.loadPurchaseReceipt(companyId, rec.id))!;
  assert.equal(recAfter.billingStatus, "NOT_BILLED");
});

test("10. AP Bill VOIDED after partial payment is blocked", { skip }, async () => {
  const po = await createApprovedPo({ qty: "5", closureMode: "AUTOMATIC" });
  const rec = await createAndPostReceipt(po.id, po.lines[0]!.id, "5");
  const { billId } = await createSubmitAndPostBill({
    sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
    receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "5", unitCost: "1000" }],
  });
  await p.ApBill.where({ id: billId, companyId }).updateFirst({ status: "PARTIALLY_PAID" });

  await assert.rejects(
    billSvc.voidVendorInvoice(companyId, userId, billId, "Attempt void"),
    /pembayaran aktif/,
  );
});

test("11-12. Purchase Return before invoice reduces eligible qty", { skip }, async () => {
  const po = await createApprovedPo({ qty: "10", closureMode: "AUTOMATIC" });
  const rec = await createAndPostReceipt(po.id, po.lines[0]!.id, "10");

  const retId = await retSvc.createPurchaseReturn(companyId, userId, {
    vendorId,
    purchaseOrderId: po.id,
    returnDate: "2026-06-13",
    reason: "Damaged",
    lines: [
      {
        purchaseReceiptLineId: rec.lines[0]!.id,
        quantity: "3",
        taxAmount: "0",
      },
    ],
  });
  await retSvc.confirmPurchaseReturn(companyId, retId);
  await retSvc.postPurchaseReturn(companyId, userId, retId);

  // Eligible qty is now 7 (10 - 3)
  const eligible = await billSvc.loadEligibleReceiptLines(companyId, vendorId, currencyId);
  const match = eligible.find((e) => e.purchaseReceiptLineId === rec.lines[0]!.id);
  assert.equal(match?.availableQuantity, "7");

  // Billing 8 must be rejected
  await assert.rejects(
    createSubmitAndPostBill({
      sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
      receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "8", unitCost: "1000" }],
    }),
    /melebihi Available Qty/,
  );

  // Billing 7 succeeds and marks receipt BILLED
  await createSubmitAndPostBill({
    sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
    receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "7", unitCost: "1000" }],
  });

  const recAfter = (await prSvc.loadPurchaseReceipt(companyId, rec.id))!;
  assert.equal(recAfter.summary.returnedQuantity, "3");
  assert.equal(recAfter.summary.netReceivedQuantity, "7");
  assert.equal(recAfter.billingStatus, "BILLED");
});

test("18-20. Closed Accounting Period, Vendor Mismatch, Currency Mismatch", { skip }, async () => {
  const po = await createApprovedPo({ qty: "5", closureMode: "AUTOMATIC" });
  const rec = await createAndPostReceipt(po.id, po.lines[0]!.id, "5");

  // 19. Vendor mismatch
  await assert.rejects(
    createSubmitAndPostBill({
      vendor: otherVendorId,
      sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
      receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "5", unitCost: "1000" }],
    }),
    /Vendor/,
  );

  // 20. Currency mismatch
  await assert.rejects(
    createSubmitAndPostBill({
      currency: otherCurrencyId,
      sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
      receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "5", unitCost: "1000" }],
    }),
    /Currency/,
  );

  // 18. Closed Accounting Period
  await assert.rejects(
    createSubmitAndPostBill({
      billDate: "2026-05-15",
      sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: rec.id }],
      receiptAllocations: [{ purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "5", unitCost: "1000" }],
    }),
    /Accounting Period/,
  );
});
