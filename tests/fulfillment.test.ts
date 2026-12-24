import { test } from "node:test";
import assert from "node:assert/strict";
import { headerFulfillment, lineFulfillment, toScaled } from "../app/.server/procurement/fulfillment";

const s = (q: string, a: string, c = "0") => lineFulfillment(toScaled(q), toScaled(a), toScaled(c));

test("status line", () => {
  assert.equal(s("10", "0"), "OPEN");
  assert.equal(s("10", "4"), "PARTIALLY_ALLOCATED");
  assert.equal(s("10", "10"), "CLOSED");
  assert.equal(s("10", "4", "6"), "CANCELLED");
});

test("status header", () => {
  assert.equal(headerFulfillment(["CLOSED", "OPEN"]), "PARTIALLY_ALLOCATED");
  assert.equal(headerFulfillment(["CLOSED", "CANCELLED"]), "COMPLETED");
  assert.equal(headerFulfillment(["CANCELLED"]), "CANCELLED");
  assert.equal(headerFulfillment(["OPEN", "CANCELLED"]), "OPEN");
});
