/** Butuh PostgreSQL khusus test yang sudah di-migrate. Jalankan dengan TEST_DATABASE=1. */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/prisma/db";
import * as prq from "../app/routes/procurement/purchase-requisitions/purchase-requisition.server";
import * as pr from "../app/routes/procurement/purchase-requests/purchase-request.server";
import * as alloc from "../app/.server/procurement/allocation.server";
import * as bid from "../app/.server/procurement/bidding.server";
import { decideApprovalTask } from "../app/.server/approval-engine/approval-engine.server";

const skip = process.env.TEST_DATABASE !== "1";
const p = db.orm.public;
const tag = `b${Date.now().toString(36)}`;
let company: string, user: string, uom: string, branch: string, wh: string, idr: string, usd: string;
const vendors: string[] = [];

before(async () => {
  if (skip) return;
  const currency = async (code: string) =>
    (await p.Currency.where({ currencyCode: code }).first())?.id ??
    (await p.Currency.create({ currencyCode: code, currencyName: code })).id;
  idr = await currency("IDR");
  usd = await currency("USD");
  company = (await p.Company.create({ companyCode: tag, companyName: "Bidding", baseCurrencyId: idr })).id;
  user = (await p.AppUser.create({ username: tag, fullName: "Buyer", email: `${tag}@x.test`, passwordHash: "x" })).id;
  await p.UserCompany.create({ userId: user, companyId: company });
  uom = (await p.UnitOfMeasure.create({ uomCode: tag, uomName: "Unit" })).id;
  branch = (await p.Branch.create({ companyId: company, branchCode: "A", branchName: "A" })).id;
  wh = (await p.Warehouse.create({ branchId: branch, warehouseCode: "A", warehouseName: "A" })).id;
  for (const code of ["V1", "V2", "V3"])
    vendors.push((await p.Vendor.create({ companyId: company, vendorCode: code, vendorName: code })).id);
});
after(async () => { if (!skip) await db.close(); });

const prqLine = (quantity: string) => ({
  branchId: branch, warehouseId: wh, inventoryItemId: null, description: "Item", quantity, uomId: uom,
  requiredDate: null, estimatedUnitCost: "1000",
});
const newPrq = async () => {
  const id = await prq.createPurchaseRequisition(company, {
    requisitionDate: "2026-12-23", requiredDate: "2099-01-01", branchId: null, costCenterId: null, description: "",
    lines: [prqLine("10"), prqLine("4")],
  });
  await prq.submitPurchaseRequisition(company, user, id);
  return id;
};
const data = (id: string) => bid.getBiddingData(company, id, { view: true, comparison: true });
const quote = async (id: string, vendorId: string, price: string, opts: { currencyId?: string; rate?: string; qty?: string; skipLast?: boolean } = {}) => {
  const lines = (await data(id)).lines;
  return bid.createQuotation(company, user, id, {
    vendorId, vendorReference: "", quotationDate: "2026-12-23", validUntil: "2099-01-01",
    currencyId: opts.currencyId ?? idr, exchangeRate: opts.rate ?? "", paymentTermId: "", deliveryDays: "7", description: "",
    lines: lines.slice(0, opts.skipLast ? -1 : undefined).map((l) => ({
      requisitionLineId: l.id, quantity: opts.qty ?? l.quantity, unitPrice: price, discountAmount: "1", taxAmount: "0",
    })),
  });
};

test("vendor duplikat ditolak; histori undangan tetap ada", { skip }, async () => {
  const id = await newPrq();
  await bid.addBiddingVendor(company, user, id, vendors[0]!);
  await assert.rejects(bid.addBiddingVendor(company, user, id, vendors[0]!), /sudah terdaftar/);
  const row = (await data(id)).vendors[0]!;
  await bid.updateParticipation(company, user, id, row.id, "CANCELLED");
  assert.equal((await data(id)).vendors[0]!.status, "CANCELLED");
});

test("revisi, comparison multi currency, award, dan beberapa PO", { skip }, async () => {
  const id = await newPrq();
  const q1 = await quote(id, vendors[0]!, "100");
  const q2 = await quote(id, vendors[1]!, "2", { currencyId: usd, rate: "16000" });
  const partial = await quote(id, vendors[2]!, "1", { skipLast: true });
  for (const q of [q1, q2, partial]) await bid.submitQuotation(company, user, id, q);

  const rev = await bid.reviseQuotation(company, user, id, q1);
  const mine = (await data(id)).quotations.filter((q) => q.vendorId === vendors[0]);
  assert.equal(mine.length, 2);
  assert.deepEqual(mine.filter((q) => q.isCurrent).map((q) => q.id), [rev]);
  await bid.submitQuotation(company, user, id, rev);

  let view = await data(id);
  const byId = (qid: string) => view.comparison.find((c) => c.quotationId === qid)!;
  assert.equal(byId(q2).normalized, ((2 * 14 - 2) * 16000).toFixed(6));
  assert.equal(byId(partial).eligible, false);

  await assert.rejects(bid.createAward(company, user, id, rev, "x"), /Tutup bidding/);
  await bid.setBiddingClosed(company, user, id, true);
  await assert.rejects(bid.createAward(company, user, id, partial, "x"), /tidak eligible/);
  await assert.rejects(bid.createAward(company, user, id, q1, "x"), /revisi terkini/);

  const results = await Promise.allSettled([
    bid.createAward(company, user, id, rev, "termurah"),
    bid.createAward(company, user, id, rev, "termurah"),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  await assert.rejects(bid.reviseQuotation(company, user, id, rev), /ditutup|Award/);

  view = await data(id);
  const order = (key: string, a: string, b: string) => bid.createOrderFromAward(company, user, id, {
    orderDate: "2026-12-23", expectedDate: "", idempotencyKey: key,
    lines: [{ requisitionLineId: view.lines[0]!.id, quantity: a }, { requisitionLineId: view.lines[1]!.id, quantity: b }],
  });
  await assert.rejects(order("early", "1", ""), /APPROVED/);
  await bid.submitAward(company, user, id);

  const first = await order("k1", "3", "");
  assert.equal(await order("k1", "3", ""), first, "double submit tidak membuat PO baru");
  await assert.rejects(order("k2", "8", ""), /melebihi/);
  await order("k3", "7", "4");
  await assert.rejects(order("k4", "1", ""), /melebihi/);
  await assert.rejects(bid.cancelAward(company, user, id, "batal"), /PO/);

  view = await data(id);
  assert.equal(view.orders.length, 2);
  assert.ok(view.balance.every((b) => Number(b.remaining) === 0));
  assert.equal((await prq.getPurchaseRequisition(company, id))!.status, "CONVERTED");
  const total = view.orders.reduce((s, o) => s + Number(o.grandTotal), 0);
  assert.equal(total.toFixed(6), Number(view.awards[0]!.grandTotal).toFixed(6), "total PO = total Award");
  const orderIds = view.orders.map((o) => o.id);
  const poLines = await p.PurchaseOrderLine.where((l) => l.purchaseOrderId.in(orderIds)).all();
  assert.ok(poLines.every((l) => Number(l.unitPrice) === 100));
  assert.ok(view.activity.some((a) => a.action === "PO_CREATED"));
});

test("Award melalui Approval Engine: reject lalu award ulang; cancel menjaga histori", { skip }, async () => {
  const id = await newPrq();
  const q = await quote(id, vendors[0]!, "50");
  await bid.submitQuotation(company, user, id, q);
  await bid.setBiddingClosed(company, user, id, true);

  const map = await p.ApprovalMap.create({ companyId: company, code: tag, name: "Award", documentType: "PURCHASE_REQUISITION_AWARD" });
  const step = await p.ApprovalMapStep.create({ approvalMapId: map.id, stepNumber: 1, name: "Manager" });
  const rule = await p.ApprovalMapRule.create({ approvalMapStepId: step.id, name: "Default", priority: 1, isDefault: true });
  await p.ApprovalRuleApprover.create({ approvalRuleId: rule.id, approverType: "USER", userId: user });
  await p.ApprovalEntitySetting.create({ companyId: company, documentType: "PURCHASE_REQUISITION_AWARD", approvalMapId: map.id });

  const decide = async (awardId: string, decision: "APPROVE" | "REJECT") => {
    const cycle = await p.ApprovalCycle.where({ companyId: company, documentId: awardId, status: "PENDING" }).first();
    const task = await p.ApprovalTask.where({ approvalCycleId: cycle!.id, status: "PENDING" }).first();
    const result = await decideApprovalTask({ companyId: company, actorUserId: user, taskId: task!.id, decision, comments: "ok" });
    assert.ok(result.success, result.success ? "" : result.message);
    await bid.syncAwardApprovalOutcome(company, awardId);
  };

  const first = await bid.createAward(company, user, id, q, "a");
  await bid.submitAward(company, user, id);
  assert.equal((await data(id)).phase, "PENDING_AWARD_APPROVAL");
  await assert.rejects(bid.cancelAward(company, user, id, "x"), /approval/);
  await decide(first, "REJECT");
  assert.equal((await data(id)).awards.filter((a) => a.active).length, 0);

  const second = await bid.createAward(company, user, id, q, "b");
  await bid.submitAward(company, user, id);
  await decide(second, "APPROVE");
  assert.equal((await data(id)).phase, "AWARDED");
  await bid.cancelAward(company, user, id, "salah vendor");
  assert.equal((await data(id)).awards.length, 2);
});

test("PRQ dari beberapa PR mempertahankan sumber", { skip }, async () => {
  const request = async () => {
    const rid = await pr.createPurchaseRequest(company, user, {
      requestDate: "2026-12-23", requiredDate: "2026-12-30", costCenterId: null, description: "",
      lines: [{ id: null, ...prqLine("5") }],
    } as never);
    await pr.submitPurchaseRequest(company, user, rid);
    return (await pr.getPurchaseRequest(company, rid))!.lines[0]!.id;
  };
  const made = await alloc.createRequisitionFromRequestLines(company, [
    { requestLineId: await request(), quantity: "5" }, { requestLineId: await request(), quantity: "2" },
  ]);
  const doc = (await prq.getPurchaseRequisition(company, made.id))!;
  assert.equal(doc.lines.length, 1);
  assert.equal(doc.lines[0]!.sources.length, 2);
});

test("quotation dengan quantity parsial tidak dapat di-award", { skip }, async () => {
  const id = await newPrq();
  const q = await quote(id, vendors[0]!, "10", { qty: "3" });
  await bid.submitQuotation(company, user, id, q);
  await bid.setBiddingClosed(company, user, id, true);
  await assert.rejects(bid.createAward(company, user, id, q, "x"), /quantity/);
});
