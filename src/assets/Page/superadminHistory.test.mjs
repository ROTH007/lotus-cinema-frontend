import test from "node:test";
import assert from "node:assert/strict";
import { filterHistory, pageOf } from "./superadminHistory.js";

const H = [
  { id: 1, status: "APPROVED", branchName: "Aeon Mall", reason: "Power works", requestedBy: 2, decidedBy: 4 },
  { id: 2, status: "REJECTED", branchName: "Chip Mong", reason: "Not needed", requestedBy: 3, decidedBy: 4 },
  { id: 3, status: "APPROVED", branchName: "Siem Reap", reason: "Renovation", requestedBy: 2, decidedBy: 4 },
];

test("filterHistory: status and text search combine", () => {
  assert.deepEqual(filterHistory(H, { status: "APPROVED" }).map((r) => r.id), [1, 3]);
  assert.deepEqual(filterHistory(H, { query: "  CHIP " }).map((r) => r.id), [2]);
  assert.deepEqual(filterHistory(H, { query: "renov", status: "REJECTED" }).map((r) => r.id), []);
  assert.deepEqual(filterHistory(H, { query: "4" }).map((r) => r.id), [1, 2, 3]); // decided-by id
  assert.equal(filterHistory(H).length, 3);
});

test("pageOf: slices, reports the page count, and clamps an out-of-range page", () => {
  const p = pageOf([1, 2, 3, 4, 5], 2, 2);
  assert.deepEqual([p.rows, p.page, p.pages, p.total], [[3, 4], 2, 3, 5]);
  assert.equal(pageOf([1, 2, 3], 9, 2).page, 2);
  assert.deepEqual(pageOf([], 1, 10), { rows: [], page: 1, pages: 1, total: 0 });
});
