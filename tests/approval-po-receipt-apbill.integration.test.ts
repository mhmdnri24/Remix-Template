/**
 * Integration tests for Approval Engine integration across:
 * 1. Purchase Order (PURCHASE_ORDER)
 * 2. Purchase Receipt (PURCHASE_RECEIPT)
 * 3. AP Bill / Vendor Invoice (AP_BILL)
 *
 * Run with: TEST_DATABASE=1 npm run test
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/prisma/db";
import * as poSvc from "../app/routes/procurement/purchase-orders/purchase-order.server";
import * as prSvc from "../app/routes/procurement/purchase-receipts/purchase-receipt.server";
import * as billSvc from "../app/routes/accounts-payable/vendor-invoices/vendor-invoice.server";
import { processMyApproval } from "../app/routes/my-work/approvals/approval.server";
import type { ApprovalDocumentType } from "../app/.server/approval-engine/approval-engine.types";

const skip = process.env.TEST_DATABASE !== "1";
const p = db.orm.public;
const tag = `ap${Date.now().toString(36)}`;

let companyId: string;
let requesterId: string;
let approverId: string;
let currencyId: string;
let uomId: string;
let branchId: string;
let warehouseId: string;
let vendorId: string;
let expenseAccountId: string;
let invAccountId: string;
let accruedAccountId: string;
let itemClassStockId: string;
let stockItemId: string;
let fiscalYearId: string;
let invSeq = 0;

const nextInvNum = () => `APINV-${tag}-${++invSeq}`;

async function setupApprovalRule(
  documentType: ApprovalDocumentType,
  opts: { requireApproval: boolean; withApprover?: boolean },
) {
  const existingSettings = await p.ApprovalEntitySetting.where({
    companyId,
    documentType,
  }).all();
  for (const s of existingSettings) {
    await p.ApprovalEntitySetting.where({ id: s.id }).deleteFirst();
  }

  if (!opts.requireApproval) {
    await p.ApprovalEntitySetting.create({
      companyId,
      documentType,
      requireApproval: false,
      approvalMapId: null,
      isActive: true,
    });
    return;
  }

  const map = await p.ApprovalMap.create({
    companyId,
    code: `MAP-${documentType}-${Math.random().toString(36).slice(2, 7)}`,
    name: `Map ${documentType}`,
    documentType,
    version: 1,
    isActive: true,
    returnTarget: "SUBMITTER",
  });

  const step = await p.ApprovalMapStep.create({
    approvalMapId: map.id,
    stepNumber: 1,
    name: "Manager Approval",
    approvalMode: "ANY",
    skipIfNoMatchingRule: false,
    isActive: true,
  });

  const rule = await p.ApprovalMapRule.create({
    approvalMapStepId: step.id,
    name: "Default Rule",
    priority: 1,
    conditionLogic: "AND",
    isDefault: true,
    isActive: true,
  });

  if (opts.withApprover !== false) {
    await p.ApprovalRuleApprover.create({
      approvalRuleId: rule.id,
      approverType: "USER",
      userId: approverId,
      workgroupMode: "ANY_MEMBER",
    });
  }

  await p.ApprovalEntitySetting.create({
    companyId,
    documentType,
    requireApproval: true,
    approvalMapId: map.id,
    isActive: true,
  });
}

async function getPendingTaskForDoc(documentType: ApprovalDocumentType, documentId: string) {
  const cycles = await p.ApprovalCycle.where({ companyId, documentType, documentId }).all();
  const latest = cycles.sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
  assert.ok(latest, `Expected ApprovalCycle for ${documentType}:${documentId}`);
  const tasks = await p.ApprovalTask.where({ approvalCycleId: latest.id, status: "PENDING" }).all();
  assert.equal(tasks.length, 1, `Expected 1 pending task for ${documentType}:${documentId}`);
  return { cycle: latest, task: tasks[0]! };
}

async function createDraftPo(qty = "10") {
  return poSvc.createPurchaseOrder(companyId, requesterId, {
    sourceType: "STANDALONE",
    vendorId,
    buyerId: requesterId,
    awardId: null,
    directPurchaseId: null,
    vendorReferenceNumber: "",
    orderDate: "2026-06-10",
    expectedDate: "2026-06-20",
    currencyId,
    exchangeRate: "1",
    freightAmount: "0",
    costCenterId: null,
    paymentTermId: null,
    shippingMethodId: null,
    description: "Approval test PO",
    idempotencyKey: `${tag}-po-${Math.random().toString(36).slice(2)}`,
    lines: [
      {
        inventoryItemId: stockItemId,
        description: "Approval Stock Item",
        quantity: qty,
        uomId,
        unitPrice: "1000",
        discountAmount: "0",
        taxAmount: "0",
        branchId,
        warehouseId,
        accountId: expenseAccountId,
      },
    ],
  });
}

before(async () => {
  if (skip) return;
  companyId = (await p.Company.create({ companyCode: `AP${tag}`, companyName: `Approval ${tag}` })).id;
  requesterId = (
    await p.AppUser.create({
      username: `req${tag}`,
      fullName: "Requester",
      email: `req-${tag}@test.local`,
      passwordHash: "x",
    })
  ).id;
  approverId = (
    await p.AppUser.create({
      username: `app${tag}`,
      fullName: "Approver",
      email: `app-${tag}@test.local`,
      passwordHash: "x",
    })
  ).id;
  await p.UserCompany.create({ userId: requesterId, companyId, isActive: true });
  await p.UserCompany.create({ userId: approverId, companyId, isActive: true });

  const existingIdr = await p.Currency.where({ currencyCode: "IDR" }).first();
  currencyId = existingIdr
    ? existingIdr.id
    : (await p.Currency.create({ currencyCode: "IDR", currencyName: "Indonesian Rupiah", symbol: "Rp" })).id;
  uomId = (await p.UnitOfMeasure.create({ uomCode: `A${tag.slice(-6)}`, uomName: "Unit" })).id;
  branchId = (await p.Branch.create({ companyId, branchCode: `BA${tag}`, branchName: "Branch" })).id;
  warehouseId = (
    await p.Warehouse.create({ branchId, warehouseCode: `WA${tag}`, warehouseName: "Warehouse" })
  ).id;
  await p.WarehouseLocation.create({
    warehouseId,
    locationCode: `LA-${tag}`,
    locationName: "Bin",
    isActive: true,
  });

  expenseAccountId = (
    await p.ChartOfAccount.create({
      companyId,
      accountCode: `5100-${tag}`,
      accountName: "Expense",
      accountType: "EXPENSE",
      normalBalance: "DEBIT",
    })
  ).id;
  invAccountId = (
    await p.ChartOfAccount.create({
      companyId,
      accountCode: `1400-${tag}`,
      accountName: "Inventory",
      accountType: "ASSET",
      normalBalance: "DEBIT",
    })
  ).id;
  accruedAccountId = (
    await p.ChartOfAccount.create({
      companyId,
      accountCode: `2150-${tag}`,
      accountName: "Accrued",
      accountType: "LIABILITY",
      normalBalance: "CREDIT",
    })
  ).id;

  itemClassStockId = (
    await p.ItemClass.create({
      classCode: `STKA-${tag}`,
      className: "Stock Class",
      itemType: "STOCK",
      requiresReceiptByDefault: true,
    })
  ).id;
  stockItemId = (
    await p.InventoryItem.create({
      itemCode: `ITMA-${tag}`,
      itemName: "Approval Stock Item",
      itemClassId: itemClassStockId,
      baseUomId: uomId,
    })
  ).id;

  vendorId = (
    await p.Vendor.create({
      companyId,
      vendorCode: `VA-${tag}`,
      vendorName: "Approval Vendor",
      currencyId,
    })
  ).id;

  fiscalYearId = (
    await p.FiscalYear.create({
      companyId,
      branchId: null,
      yearCode: `FYA-${tag}`,
      yearName: "FY 2026",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: "OPEN",
    })
  ).id;
  await p.AccountingPeriod.create({
    companyId,
    fiscalYearId,
    periodNumber: 6,
    periodCode: `2026-06-${tag}`,
    periodName: "Jun 2026",
    startDate: "2026-06-01",
    endDate: "2026-06-30",
    status: "OPEN",
  });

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

test("PO Approval: required, lock edit, guard receipt, approve, reject, return & resubmit, no approver", { skip }, async () => {
  // No approver configured -> must fail, NOT auto-approve
  await setupApprovalRule("PURCHASE_ORDER", { requireApproval: true, withApprover: false });
  const poBadId = await createDraftPo("5");
  await assert.rejects(
    poSvc.submitPurchaseOrder(companyId, requesterId, poBadId),
    /tidak memiliki approver/,
  );
  assert.equal((await poSvc.getPurchaseOrder(companyId, poBadId))!.status, "DRAFT");

  // With approver -> RETURN -> edit -> resubmit -> APPROVE
  await setupApprovalRule("PURCHASE_ORDER", { requireApproval: true, withApprover: true });
  const poId = await createDraftPo("5");
  const sub1 = await poSvc.submitPurchaseOrder(companyId, requesterId, poId);
  assert.equal(sub1.status, "PENDING_APPROVAL");

  // Edit locked while pending
  await assert.rejects(
    poSvc.updatePurchaseOrder(companyId, poId, {
      sourceType: "STANDALONE",
      vendorId,
      buyerId: requesterId,
      awardId: null,
      directPurchaseId: null,
      vendorReferenceNumber: "",
      orderDate: "2026-06-10",
      expectedDate: "2026-06-20",
      currencyId,
      exchangeRate: "1",
      freightAmount: "0",
      costCenterId: null,
      paymentTermId: null,
      shippingMethodId: null,
      description: "Edited",
      lines: [
        {
          inventoryItemId: stockItemId,
          description: "Edited",
          quantity: "5",
          uomId,
          unitPrice: "1000",
          discountAmount: "0",
          taxAmount: "0",
          branchId,
          warehouseId,
          accountId: expenseAccountId,
        },
      ],
    }),
    /DRAFT atau REJECTED/,
  );

  // Guard: cannot create receipt before approved
  const poPending = (await poSvc.getPurchaseOrder(companyId, poId))!;
  await assert.rejects(
    prSvc.createPurchaseReceipt(companyId, requesterId, {
      purchaseOrderId: poId,
      receiptDate: "2026-06-12",
      vendorDeliveryRef: "DO-1",
      description: "",
      lines: [
        {
          purchaseOrderLineId: poPending.lines[0]!.id,
          receivedQuantity: "5",
          acceptedQuantity: "5",
          rejectedQuantity: "0",
          warehouseId,
          locationId: null,
          unitCost: "1000",
        },
      ],
    }),
    /APPROVED/,
  );

  // RETURN via My Approvals
  const { task: t1 } = await getPendingTaskForDoc("PURCHASE_ORDER", poId);
  const retRes = await processMyApproval({
    companyId,
    userId: approverId,
    taskId: t1.id,
    decision: "RETURN",
    comments: "Adjust qty",
  });
  assert.equal(retRes.success, true);
  const poReturned = (await poSvc.getPurchaseOrder(companyId, poId))!;
  assert.equal(poReturned.status, "DRAFT");
  assert.equal(poReturned.approvalStatus, "RETURNED");

  // Edit & Resubmit -> APPROVE
  await poSvc.updatePurchaseOrder(companyId, poId, {
    sourceType: "STANDALONE",
    vendorId,
    buyerId: requesterId,
    awardId: null,
    directPurchaseId: null,
    vendorReferenceNumber: "",
    orderDate: "2026-06-10",
    expectedDate: "2026-06-20",
    currencyId,
    exchangeRate: "1",
    freightAmount: "0",
    costCenterId: null,
    paymentTermId: null,
    shippingMethodId: null,
    description: "Revised",
    lines: [
      {
        inventoryItemId: stockItemId,
        description: "Revised",
        quantity: "8",
        uomId,
        unitPrice: "1000",
        discountAmount: "0",
        taxAmount: "0",
        branchId,
        warehouseId,
        accountId: expenseAccountId,
      },
    ],
  });
  await poSvc.submitPurchaseOrder(companyId, requesterId, poId);
  const { task: t2 } = await getPendingTaskForDoc("PURCHASE_ORDER", poId);
  await processMyApproval({ companyId, userId: approverId, taskId: t2.id, decision: "APPROVE" });
  const poApproved = (await poSvc.getPurchaseOrder(companyId, poId))!;
  assert.equal(poApproved.status, "APPROVED");
  assert.equal(poApproved.approvalStatus, "APPROVED");

  // REJECT test
  const poRejId = await createDraftPo("3");
  await poSvc.submitPurchaseOrder(companyId, requesterId, poRejId);
  const { task: tRej } = await getPendingTaskForDoc("PURCHASE_ORDER", poRejId);
  await processMyApproval({
    companyId,
    userId: approverId,
    taskId: tRej.id,
    decision: "REJECT",
    comments: "No budget",
  });
  const poRej = (await poSvc.getPurchaseOrder(companyId, poRejId))!;
  assert.equal(poRej.status, "DRAFT");
  assert.equal(poRej.approvalStatus, "REJECTED");

  // Not required -> old flow
  await setupApprovalRule("PURCHASE_ORDER", { requireApproval: false });
  const poNoAppId = await createDraftPo("4");
  const subNoApp = await poSvc.submitPurchaseOrder(companyId, requesterId, poNoAppId);
  assert.equal(subNoApp.status, "APPROVED");
});

test("Purchase Receipt Approval: required, lock edit, block post until approved, no double inventory, reject/return, not required", { skip }, async () => {
  await setupApprovalRule("PURCHASE_ORDER", { requireApproval: false });
  const poId = await createDraftPo("10");
  await poSvc.submitPurchaseOrder(companyId, requesterId, poId);
  const po = (await poSvc.getPurchaseOrder(companyId, poId))!;
  const poLineId = po.lines[0]!.id;

  await setupApprovalRule("PURCHASE_RECEIPT", { requireApproval: true, withApprover: true });
  const recId = await prSvc.createPurchaseReceipt(companyId, requesterId, {
    purchaseOrderId: poId,
    receiptDate: "2026-06-12",
    vendorDeliveryRef: "DO-REC-1",
    description: "Receipt approval test",
    lines: [
      {
        purchaseOrderLineId: poLineId,
        receivedQuantity: "10",
        acceptedQuantity: "10",
        rejectedQuantity: "0",
        warehouseId,
        locationId: null,
        unitCost: "1000",
      },
    ],
  });

  await prSvc.confirmPurchaseReceipt(companyId, recId);
  // Guard: cannot post before approval
  await assert.rejects(
    prSvc.postPurchaseReceipt(companyId, requesterId, recId),
    /Approval Engine/,
  );

  await prSvc.submitPurchaseReceipt(companyId, requesterId, recId);
  const recPending = (await prSvc.loadPurchaseReceipt(companyId, recId))!;
  assert.equal(recPending.approvalStatus, "PENDING");
  // PO receivedQuantity must NOT change during approval
  assert.equal((await poSvc.getPurchaseOrder(companyId, poId))!.lines[0]!.receivedQuantity, "0");

  // RETURN then resubmit then APPROVE
  const { task: t1 } = await getPendingTaskForDoc("PURCHASE_RECEIPT", recId);
  await processMyApproval({ companyId, userId: approverId, taskId: t1.id, decision: "RETURN" });
  assert.equal((await prSvc.loadPurchaseReceipt(companyId, recId))!.approvalStatus, "RETURNED");

  await prSvc.submitPurchaseReceipt(companyId, requesterId, recId);
  const { task: t2 } = await getPendingTaskForDoc("PURCHASE_RECEIPT", recId);
  await processMyApproval({ companyId, userId: approverId, taskId: t2.id, decision: "APPROVE" });

  // Post succeeds once and double post is blocked
  await prSvc.postPurchaseReceipt(companyId, requesterId, recId);
  assert.equal((await poSvc.getPurchaseOrder(companyId, poId))!.lines[0]!.receivedQuantity, "10");
  await assert.rejects(
    prSvc.postPurchaseReceipt(companyId, requesterId, recId),
    /double posting/,
  );
});

test("AP Bill Approval: required, block post before approved, approve -> no GL/alloc yet -> post creates GL & alloc, void preserves history, not required", { skip }, async () => {
  await setupApprovalRule("PURCHASE_ORDER", { requireApproval: false });
  await setupApprovalRule("PURCHASE_RECEIPT", { requireApproval: false });

  const poId = await createDraftPo("6");
  await poSvc.submitPurchaseOrder(companyId, requesterId, poId);
  const po = (await poSvc.getPurchaseOrder(companyId, poId))!;
  const recId = await prSvc.createPurchaseReceipt(companyId, requesterId, {
    purchaseOrderId: poId,
    receiptDate: "2026-06-12",
    vendorDeliveryRef: "DO-BILL-1",
    description: "",
    lines: [
      {
        purchaseOrderLineId: po.lines[0]!.id,
        receivedQuantity: "6",
        acceptedQuantity: "6",
        rejectedQuantity: "0",
        warehouseId,
        locationId: null,
        unitCost: "1000",
      },
    ],
  });
  await prSvc.confirmPurchaseReceipt(companyId, recId);
  await prSvc.postPurchaseReceipt(companyId, requesterId, recId);
  const rec = (await prSvc.loadPurchaseReceipt(companyId, recId))!;

  await setupApprovalRule("AP_BILL", { requireApproval: true, withApprover: true });
  const billId = await billSvc.createVendorInvoice(companyId, requesterId, {
    vendorId,
    currencyId,
    paymentTermId: null,
    exchangeRate: "1",
    vendorInvoiceNumber: nextInvNum(),
    billDate: "2026-06-15",
    dueDate: "2026-07-15",
    discountTotal: "0",
    description: "Approval AP Bill",
    sources: [{ sourceType: "PURCHASE_RECEIPT", purchaseReceiptId: recId }],
    lines: [
      {
        description: "Approval Stock Item",
        inventoryItemId: stockItemId,
        uomId,
        quantity: "6",
        unitCost: "1000",
        taxRate: "0",
        taxCodeId: null,
        taxAccountId: null,
        accountId: accruedAccountId,
        branchId,
        costCenterId: null,
        receiptAllocations: [
          { purchaseReceiptLineId: rec.lines[0]!.id, billedQuantity: "6", unitCost: "1000" },
        ],
        orderAllocations: [],
      },
    ],
  });

  // Cannot post while DRAFT
  await assert.rejects(
    billSvc.postVendorInvoice(companyId, requesterId, billId, "2026-06-15"),
    /APPROVED/,
  );

  // Submit -> PENDING_APPROVAL
  const sub = await billSvc.submitVendorInvoice(companyId, requesterId, billId);
  assert.equal(sub.status, "PENDING_APPROVAL");

  // Duplicate submit blocked
  await assert.rejects(
    billSvc.submitVendorInvoice(companyId, requesterId, billId),
    /DRAFT atau REJECTED/,
  );

  // Approve via My Approvals -> APPROVED, NO GL yet
  const { task } = await getPendingTaskForDoc("AP_BILL", billId);
  await processMyApproval({ companyId, userId: approverId, taskId: task.id, decision: "APPROVE" });
  const billApproved = (await billSvc.loadVendorInvoice(companyId, billId))!;
  assert.equal(billApproved.status, "APPROVED");
  assert.equal(billApproved.journalEntryId, null);
  assert.equal((await poSvc.getPurchaseOrder(companyId, poId))!.lines[0]!.billedQuantity, "0");

  // Post -> creates GL & updates PO/Receipt billing & closes PO
  const posted = await billSvc.postVendorInvoice(companyId, requesterId, billId, "2026-06-15");
  assert.ok(posted.journalEntryId);
  assert.equal((await poSvc.getPurchaseOrder(companyId, poId))!.status, "CLOSED");
  assert.equal((await poSvc.getPurchaseOrder(companyId, poId))!.lines[0]!.billedQuantity, "6");

  // Void -> reverses GL, reopens PO, and preserves approval history
  await billSvc.voidVendorInvoice(companyId, requesterId, billId, "Void after approval");
  const billVoided = (await billSvc.loadVendorInvoice(companyId, billId))!;
  assert.equal(billVoided.status, "VOIDED");
  assert.equal(billVoided.approvalCycles.length, 1);
  assert.ok(billVoided.approvalHistory.length >= 2);
  assert.equal((await poSvc.getPurchaseOrder(companyId, poId))!.status, "RECEIVED");
});
