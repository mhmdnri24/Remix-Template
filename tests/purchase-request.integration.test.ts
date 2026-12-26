/** Butuh PostgreSQL kosong/khusus test yang sudah di-migrate. Jalankan dengan TEST_DATABASE=1. */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/prisma/db";
import * as pr from "../app/routes/procurement/purchase-requests/purchase-request.server";
import * as alloc from "../app/.server/procurement/allocation.server";
import * as down from "../app/.server/procurement/downstream.server";
import { decideApprovalTask } from "../app/.server/approval-engine/approval-engine.server";

const skip = process.env.TEST_DATABASE !== "1";
const p = db.orm.public;
const tag = Date.now().toString(36);
let company: string, user: string, uom: string;
let a: { branch: string; wh: string }, b: { branch: string; wh: string };

const line = (
  loc: { branch: string; wh: string },
  quantity = "10",
  id: string | null = null,
) => ({
  id,
  branchId: loc.branch,
  warehouseId: loc.wh,
  inventoryItemId: null,
  description: "Item",
  quantity,
  uomId: uom,
  requiredDate: null,
  estimatedUnitCost: "1000",
});
const input = (lines: ReturnType<typeof line>[]) => ({
  requestDate: "2026-12-22",
  requiredDate: "2026-12-30",
  branchId: null,
  costCenterId: null,
  description: "",
  lines,
});
const get = async (id: string) => (await pr.getPurchaseRequest(company, id))!;
const make = async (lines = [line(a)]) =>
  pr.createPurchaseRequest(company, user, input(lines));
const approved = async (lines = [line(a)]) => {
  const id = await make(lines);
  await pr.submitPurchaseRequest(company, user, id);
  return get(id);
};

before(async () => {
  if (skip) return;
  company = (
    await p.Company.create({ companyCode: `T${tag}`, companyName: "Test" })
  ).id;
  user = (
    await p.AppUser.create({
      username: `u${tag}`,
      fullName: "Tester",
      email: `${tag}@x.test`,
      passwordHash: "x",
    })
  ).id;
  await p.UserCompany.create({ userId: user, companyId: company });
  uom = (await p.UnitOfMeasure.create({ uomCode: `U${tag}`, uomName: "Unit" }))
    .id;
  const site = async (code: string) => {
    const branch = (
      await p.Branch.create({
        companyId: company,
        branchCode: code,
        branchName: code,
      })
    ).id;
    const wh = (
      await p.Warehouse.create({
        branchId: branch,
        warehouseCode: code,
        warehouseName: code,
      })
    ).id;
    return { branch, wh };
  };
  a = await site("A");
  b = await site("B");
});
after(async () => {
  if (!skip) await db.close();
});

test("menolak warehouse dari branch lain", { skip }, async () => {
  await assert.rejects(
    make([line({ branch: a.branch, wh: b.wh })]),
    /Warehouse/,
  );
});

test("update mempertahankan ID line; delete draft", { skip }, async () => {
  const id = await make();
  const first = (await get(id)).lines[0]!.id;
  await pr.updatePurchaseRequest(
    company,
    id,
    input([line(a, "12", first), line(b)]),
  );
  const after = await get(id);
  assert.equal(after.lines[0]!.id, first);
  assert.equal(after.lines.length, 2);
  await pr.deletePurchaseRequest(company, id);
  assert.equal(await pr.getPurchaseRequest(company, id), null);
});

test(
  "alokasi parsial, penuh, per line, multi lokasi, dan pembatalan",
  { skip },
  async () => {
    const doc = await approved([line(a), line(b, "20")]);
    assert.equal(doc.status, "APPROVED");
    const [x, y] = doc.lines.map((l) => l.id);
    const r1 = await alloc.createRequisitionFromRequestLines(company, [
      { requestLineId: x!, quantity: "4" },
    ]);
    assert.equal(
      (await get(doc.id)).lines[0]!.fulfillment,
      "PARTIALLY_ALLOCATED",
    );
    await alloc.createRequisitionFromRequestLines(company, [
      { requestLineId: x!, quantity: "6" },
    ]);
    let now = await get(doc.id);
    assert.deepEqual(
      now.lines.map((l) => l.fulfillment),
      ["CLOSED", "OPEN"],
    );
    assert.equal(now.status, "APPROVED");
    await assert.rejects(
      alloc.createRequisitionFromRequestLines(company, [
        { requestLineId: x!, quantity: "1" },
      ]),
      /melebihi/,
    );
    await assert.rejects(
      pr.cancelPurchaseRequest(company, user, doc.id),
      /alokasi/,
    );

    await alloc.cancelRequisition(company, user, r1.id, "salah");
    now = await get(doc.id);
    assert.equal(Number(now.lines[0]!.remainingQuantity), 4);
    assert.equal(now.allocations.length, 2, "riwayat tetap ada");

    await alloc.cancelRemaining(company, user, y!, "tidak jadi");
    assert.equal((await get(doc.id)).lines[1]!.fulfillment, "CANCELLED");
  },
);

test("banyak PR line: lokasi berbeda tidak digabung", { skip }, async () => {
  const doc = await approved([line(a), line(a), line(b)]);
  const req = await alloc.createRequisitionFromRequestLines(
    company,
    doc.lines.map((l) => ({ requestLineId: l.id, quantity: "1" })),
  );
  const lines = await p.PurchaseRequisitionLine.where({
    requisitionId: req.id,
  }).all();
  assert.equal(lines.length, 2);
  assert.deepEqual(
    new Set(lines.map((l) => l.warehouseId)),
    new Set([a.wh, b.wh]),
  );
  await assert.doesNotReject(down.assertReceiptWarehouse(db.orm, a.wh, []));
});

test("konkurensi tidak menyebabkan over-allocation", { skip }, async () => {
  const doc = await approved();
  const one = () =>
    alloc.createRequisitionFromRequestLines(company, [
      { requestLineId: doc.lines[0]!.id, quantity: "6" },
    ]);
  const results = await Promise.allSettled([one(), one(), one()]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(Number((await get(doc.id)).lines[0]!.allocatedQuantity), 6);
});

test("menolak alokasi PR draft dan company lain", { skip }, async () => {
  const id = await make();
  const target = [
    { requestLineId: (await get(id)).lines[0]!.id, quantity: "1" },
  ];
  await assert.rejects(
    alloc.createRequisitionFromRequestLines(company, target),
    /APPROVED/,
  );
  const other = (
    await p.Company.create({ companyCode: `O${tag}`, companyName: "Other" })
  ).id;
  await assert.rejects(
    alloc.createRequisitionFromRequestLines(other, target),
    /tidak ditemukan/,
  );
});

async function requireApproval(withApprover: boolean) {
  const map = await p.ApprovalMap.create({
    companyId: company,
    code: `M${tag}${withApprover}`,
    name: "Map",
    documentType: "PURCHASE_REQUEST",
    isActive: true,
  });
 


const step = await p.ApprovalMapStep.create({
  approvalMapId: map.id,
  stepNumber: 1,
  name: "S1",
  skipIfNoMatchingRule: true,
});

// Rule selalu dibuat, meskipun tidak memiliki approver.
const rule = await p.ApprovalMapRule.create({
  approvalMapStepId: step.id,
  name: "R",
  priority: 1,
  isDefault: true,
});

// Approver hanya dibuat jika withApprover = true.
if (withApprover) {
  await p.ApprovalRuleApprover.create({
    approvalRuleId: rule.id,
    approverType: "USER",
    userId: user,
  });
}


  const old = await p.ApprovalEntitySetting.where({
    companyId: company,
    documentType: "PURCHASE_REQUEST",
  }).first();
  const data = { approvalMapId: map.id, requireApproval: true, isActive: true };
  if (old)
    await p.ApprovalEntitySetting.where({ id: old.id }).updateFirst(data);
  else
    await p.ApprovalEntitySetting.create({
      companyId: company,
      documentType: "PURCHASE_REQUEST",
      ...data,
    });
}

test("tanpa approver tidak auto-approve", { skip }, async () => {
  await requireApproval(false);
  const id = await make();
  await assert.rejects(pr.submitPurchaseRequest(company, user, id), /approver/);
  assert.equal((await get(id)).status, "DRAFT");
  assert.equal((await get(id)).approvalCycles.length, 0);
});

for (const [decision, expected] of [
  ["APPROVE", "APPROVED"],
  ["REJECT", "REJECTED"],
  ["RETURN", "DRAFT"],
] as const) {
  test(`keputusan ${decision}`, { skip }, async () => {
    if (decision === "APPROVE") await requireApproval(true);
    const id = await make();
    await pr.submitPurchaseRequest(company, user, id);
    await assert.rejects(pr.submitPurchaseRequest(company, user, id));
    const cycle = (
      await p.ApprovalCycle.where({ companyId: company, documentId: id }).all()
    )[0]!;
    const task = (
      await p.ApprovalTask.where({ approvalCycleId: cycle.id }).all()
    )[0]!;
    const result = await decideApprovalTask({
      companyId: company,
      actorUserId: user,
      taskId: task.id,
      decision,
      comments: "ok",
    });
    assert.equal(result.success, true, JSON.stringify(result));
    await pr.syncPurchaseRequestApprovalOutcome(company, id);
    const doc = await get(id);
    assert.equal(doc.status, expected);
    assert.equal(doc.fulfillment, "OPEN");
  });
}

test("cancel draft", { skip }, async () => {
  const id = await make();
  await pr.cancelPurchaseRequest(company, user, id);
  assert.equal((await get(id)).fulfillment, "CANCELLED");
});
