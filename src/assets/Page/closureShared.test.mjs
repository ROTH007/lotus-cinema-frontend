// Pure helpers behind the Approvals page. Run with: node --test src/assets/Page/closureShared.test.mjs
import test from "node:test";
import assert from "node:assert";
import { splitRequests, formatWhen, branchClosedMessage, branchSummary, visibleTabs, branchLabel, cinemaOptions } from "./closureShared.js";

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

test("dashboard tiles and rows come from the branches and the waiting requests", () => {
  const branches = [
    { id: 2, name: "Aeon", status: "ACTIVE", isActive: true },
    { id: 3, name: "Chip", status: "TEMPORARILY_CLOSED", isActive: true },
    { id: 4, name: "Siem", status: "ACTIVE", isActive: false },
    { id: 5, name: "Old server", isActive: true }, // no status field
    { id: 6, name: "Both", status: "TEMPORARILY_CLOSED", isActive: false },
  ];
  const requests = [
    { id: 9, branchId: 3, status: "PENDING", action: "REOPEN" },
    { id: 8, branchId: 2, status: "APPROVED", action: "CLOSE_TEMP" },
  ];
  const s = branchSummary(branches, requests);
  assert.deepStrictEqual([s.open, s.temporarilyClosed, s.switchedOff, s.waiting], [2, 2, 2, 1]);
  assert.deepStrictEqual(s.rows.map((r) => [r.id, r.status, r.switchedOff, r.waiting?.id ?? null]),
    [[2, "ACTIVE", false, null], [3, "TEMPORARILY_CLOSED", false, 9], [4, "ACTIVE", true, null], [5, "ACTIVE", false, null], [6, "TEMPORARILY_CLOSED", true, null]]);
  assert.deepStrictEqual(branchSummary(undefined, undefined), { rows: [], open: 0, temporarilyClosed: 0, switchedOff: 0, waiting: 0 });
});

test("a branch manager loses the head-only tabs; a head manager keeps them all", () => {
  const tabs = ["dashboard", "movies", "banner", "popup", "offers", "locations", "showtimes", "food", "bookings", "customers", "reports", "kiosks"].map((key) => ({ key }));
  assert.deepStrictEqual(visibleTabs(tabs, 3).map((x) => x.key), ["dashboard", "movies", "locations", "showtimes", "food", "bookings", "reports", "kiosks"]);
  assert.strictEqual(visibleTabs(tabs, null), tabs);
  assert.strictEqual(visibleTabs(tabs, undefined), tabs);
});

test("header branch label and the cinema options for the assignment screen", () => {
  const branches = [{ cinemaId: 1, name: "Aeon" }, { cinemaId: 3, name: "Siem Reap" }, { cinemaId: 3, name: "Siem Reap 2" }, { cinemaId: null, name: "No cinema" }];
  assert.strictEqual(branchLabel(3, branches), "Siem Reap · Siem Reap 2");
  assert.strictEqual(branchLabel(null, branches), "");
  assert.strictEqual(branchLabel(9, branches), "");
  assert.deepStrictEqual(cinemaOptions(branches), [{ id: 1, label: "Aeon" }, { id: 3, label: "Siem Reap · Siem Reap 2" }]);
  assert.deepStrictEqual(cinemaOptions(undefined), []);
});
