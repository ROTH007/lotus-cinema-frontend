// Pure helpers behind the Approvals page. Run with: node --test src/assets/Page/closureShared.test.mjs
import test from "node:test";
import assert from "node:assert";
import { splitRequests, formatWhen, branchClosedMessage } from "./closureShared.js";

const req = (id, status, decidedAt = null) => ({ id, status, decidedAt, decidedBy: status === "PENDING" ? null : 34, requestedBy: 29, branchName: "B", action: "REOPEN", reason: "r" });

test("PENDING waits, APPROVED and REJECTED go to the history, newest decision first", () => {
  const { pending, history } = splitRequests([
    req(5, "PENDING"),
    req(4, "APPROVED", "2026-12-18T10:00:00Z"),
    req(3, "REJECTED", "2026-12-18T12:00:00Z"),
    req(2, "APPROVED", "2026-12-17T09:00:00Z"),
  ]);
  assert.deepStrictEqual(pending.map((r) => r.id), [5]);
  assert.deepStrictEqual(history.map((r) => [r.id, r.status]), [[3, "REJECTED"], [4, "APPROVED"], [2, "APPROVED"]]);
});

test("nothing decided, nothing waiting, and no list at all", () => {
  assert.deepStrictEqual(splitRequests([req(1, "PENDING")]).history, []);
  assert.deepStrictEqual(splitRequests([req(1, "APPROVED", "2026-12-18T10:00:00Z")]).pending, []);
  assert.deepStrictEqual(splitRequests(undefined), { pending: [], history: [] });
});

test("an unreadable decision time falls back to the request id, and is shown as it came", () => {
  const { history } = splitRequests([req(1, "APPROVED", "not a date"), req(2, "REJECTED", null)]);
  assert.deepStrictEqual(history.map((r) => r.id), [2, 1]);
  assert.strictEqual(formatWhen("not a date"), "not a date");
  assert.strictEqual(formatWhen(null), "");
  assert.match(formatWhen("2026-12-18T10:00:00Z"), /^2026-12-1[78] \d\d:\d\d$/);
});

test("booking banner wording follows the status alone", () => {
  assert.match(branchClosedMessage("TEMPORARILY_CLOSED").km, /^សាខានេះបានបិទបណ្ដោះអាសន្ន។/);
  assert.match(branchClosedMessage("TEMPORARILY_CLOSED").en, /temporarily closed/);
  assert.deepStrictEqual(branchClosedMessage("INACTIVE"), { en: "This branch is not open for booking.", km: "សាខានេះមិនបើកសម្រាប់កក់ទេ" });
  assert.notStrictEqual(branchClosedMessage("INACTIVE").km, branchClosedMessage("TEMPORARILY_CLOSED").km);
  for (const none of ["ACTIVE", undefined, null, ""]) assert.strictEqual(branchClosedMessage(none), null);
});
