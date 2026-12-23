import test from "node:test";
import assert from "node:assert/strict";
import {
  REQUEST_STATUS, SALE_VOID, canRequestVoid, voidBlockedReason, reasonOk, noteOk, cashierActions, approverActions, sortQueue, timeLeft, voidError, answerLost, reportTotals, isOpen,
} from "./posVoidShared.js";

const t = (en) => en;
const tk = (en, km) => km;
const NOW = Date.parse("2026-12-22T10:00:00.000Z");
const hoursAgo = (h) => new Date(NOW - h * 3600e3).toISOString();
const sale = (over = {}) => ({ status: "PAID", voidStatus: "NONE", createdAt: hoursAgo(2), ...over });

test("every request status and sale void state has English, Khmer and a colour", () => {
  for (const s of [...Object.values(REQUEST_STATUS), ...Object.values(SALE_VOID)]) assert.ok(s.en && s.km && s.cls);
  assert.deepEqual(Object.keys(REQUEST_STATUS).sort(), ["APPROVED", "CANCELLED", "COMPLETED", "EXPIRED", "PENDING", "REJECTED", "REVOKED", "WITHDRAWN"]);
});

test("a cashier can ask for a void only on a paid sale with nothing under way, within 24 hours", () => {
  assert.equal(canRequestVoid(sale(), NOW), true);
  assert.equal(canRequestVoid(sale({ createdAt: hoursAgo(24) }), NOW), true);
  assert.equal(canRequestVoid(sale({ createdAt: hoursAgo(24.1) }), NOW), false);
  assert.equal(canRequestVoid(sale({ voidStatus: "PENDING_APPROVAL" }), NOW), false);
  assert.equal(canRequestVoid(sale({ voidStatus: "AWAITING_REFUND" }), NOW), false);
  assert.equal(canRequestVoid(sale({ voidStatus: "VOIDED", status: "VOIDED" }), NOW), false);
  assert.equal(canRequestVoid(sale({ createdAt: "garbage" }), NOW), false);
  assert.equal(canRequestVoid(null, NOW), false);
});

test("the reason a void cannot be requested is spoken in the chosen language, and is null when it can", () => {
  assert.equal(voidBlockedReason(sale(), t, NOW), null);
  assert.match(voidBlockedReason(sale({ createdAt: hoursAgo(30) }), t, NOW), /24 hours/);
  assert.match(voidBlockedReason(sale({ voidStatus: "PENDING_APPROVAL" }), t, NOW), /waiting for a manager/);
  assert.match(voidBlockedReason(sale({ voidStatus: "AWAITING_REFUND" }), t, NOW), /hand back the cash/);
  assert.match(voidBlockedReason(sale({ voidStatus: "VOIDED", status: "VOIDED" }), t, NOW), /Already voided/);
  assert.notEqual(voidBlockedReason(sale({ voidStatus: "VOIDED" }), tk, NOW), voidBlockedReason(sale({ voidStatus: "VOIDED" }), t, NOW));
});

test("reason and note bounds match the server (10..500 and 5..500, trimmed)", () => {
  assert.equal(reasonOk("short"), false);
  assert.equal(reasonOk("   short    "), false);
  assert.equal(reasonOk("ten chars!"), true);
  assert.equal(reasonOk("x".repeat(500)), true);
  assert.equal(reasonOk("x".repeat(501)), false);
  assert.equal(reasonOk(null), false);
  assert.equal(noteOk("four"), false);
  assert.equal(noteOk("five!"), true);
  assert.equal(noteOk("x".repeat(501)), false);
});

const req = (over = {}) => ({ id: 1, status: "PENDING", requestedBy: { id: 7 }, refunder: { id: 7 }, assignedTo: null, requesterActive: true, refunderActive: true, ...over });

test("a cashier confirms only the refund they hold, and cancels only their own waiting request", () => {
  assert.deepEqual(cashierActions(req(), 7), { confirm: false, cancel: true, handedToMe: false, handedAway: false });
  assert.equal(cashierActions(req({ status: "APPROVED" }), 7).confirm, true);
  assert.equal(cashierActions(req({ status: "APPROVED" }), 8).confirm, false);
  // handed to 9: 7 can no longer confirm, 9 can
  const handed = req({ status: "APPROVED", assignedTo: { id: 9 }, refunder: { id: 9 } });
  assert.deepEqual(cashierActions(handed, 7), { confirm: false, cancel: false, handedToMe: false, handedAway: true });
  assert.deepEqual(cashierActions(handed, 9), { confirm: true, cancel: false, handedToMe: true, handedAway: false });
  assert.equal(cashierActions(req({ status: "COMPLETED" }), 7).confirm, false);
  assert.equal(cashierActions(req({ status: "APPROVED" }), 7).cancel, false);
});

test("an approver decides waiting requests, revokes or reassigns approved ones, and withdraws only stranded ones", () => {
  assert.deepEqual(approverActions(req()), { approve: true, onHold: false, reject: true, revoke: false, reassign: false, withdraw: false, stranded: false, holderGone: false });
  assert.deepEqual(approverActions(req({ status: "APPROVED" })), { approve: false, onHold: false, reject: false, revoke: true, reassign: true, withdraw: false, stranded: false, holderGone: false });
  const gone = approverActions(req({ status: "APPROVED", requesterActive: false, refunderActive: false }));
  assert.equal(gone.withdraw, true);
  assert.equal(gone.stranded, true);
  assert.equal(gone.holderGone, true);
  assert.equal(approverActions(req({ requesterActive: false })).withdraw, true);
  assert.equal(approverActions(req({ status: "COMPLETED", requesterActive: false })).withdraw, false);
  assert.equal(approverActions(req({ status: "REJECTED", requesterActive: false })).withdraw, false);
  assert.equal(approverActions(req({ status: "COMPLETED" })).reassign, false);
  assert.equal(isOpen(req({ status: "WITHDRAWN" })), false);
});

test("the queue shows waiting requests first, then approved ones, newest first, and nothing finished", () => {
  const q = sortQueue([req({ id: 1, status: "APPROVED" }), req({ id: 2, status: "PENDING" }), req({ id: 3, status: "COMPLETED" }), req({ id: 4, status: "PENDING" }), req({ id: 5, status: "APPROVED" }), req({ id: 6, status: "REJECTED" })]);
  assert.deepEqual(q.map((r) => r.id), [4, 2, 5, 1]);
});

test("time left in the approval", () => {
  assert.equal(timeLeft(new Date(NOW + 135 * 60e3).toISOString(), NOW, t), "2h 15m left");
  assert.equal(timeLeft(new Date(NOW + 9 * 60e3).toISOString(), NOW, t), "9m left");
  assert.equal(timeLeft(new Date(NOW - 1).toISOString(), NOW, t), "ended");
  assert.equal(timeLeft(null, NOW, t), "");
  assert.match(timeLeft(new Date(NOW + 135 * 60e3).toISOString(), NOW, tk), /ម៉ោង/);
});

test("every server refusal has wording in both languages", () => {
  const codes = ["BAD_REASON", "NOTE_REQUIRED", "TOO_OLD", "ALREADY_VOIDED", "VOID_PENDING", "NOT_FOUND", "NOT_PENDING", "ALREADY_DECIDED", "NOT_APPROVED", "APPROVAL_EXPIRED",
    "SELF_DECISION", "NOT_STRANDED", "NOT_OPEN", "CASH_STATUS_UNCERTAIN", "BAD_ASSIGNEE", "SAME_ASSIGNEE", "CHANGED", "NOT_ALLOWED", "VOIDS_NOT_SET_UP"];
  for (const code of codes) {
    const en = voidError({ code, message: "server" }, t);
    const km = voidError({ code, message: "server" }, tk);
    assert.notEqual(en, "server", code);
    assert.notEqual(km, en, code);
  }
  assert.equal(voidError({ status: 429 }, t).startsWith("Too many"), true);
  assert.equal(voidError({ status: 500, message: "boom" }, t), "boom");
  assert.equal(voidError(null, t), "Something went wrong.");
});

test("a confirmation with no answer is retried, a refusal is not", () => {
  assert.equal(answerLost(null), true);
  assert.equal(answerLost({ message: "Failed to fetch" }), true);
  assert.equal(answerLost({ status: 502 }), true);
  assert.equal(answerLost({ status: 409, code: "NOT_APPROVED" }), false);
  assert.equal(answerLost({ status: 404 }), false);
});

test("report totals", () => {
  assert.equal(reportTotals(null), null);
  assert.deepEqual(reportTotals({ grossCents: 1000, voidCents: 250, netCents: 750, salesCount: 3, voidCount: 1 }), { gross: 1000, voided: 250, net: 750, sales: 3, voids: 1 });
});

test("a suspended or deactivated cashier: no Approve, the rest stays, and the screen says why", () => {
  const pending = approverActions(req({ requesterStatus: "SUSPENDED" }));
  assert.equal(pending.approve, false);
  assert.equal(pending.reject, true);
  assert.equal(pending.onHold, true);
  assert.equal(pending.withdraw, false, "they are still a member: withdraw is only for cashiers who left");
  const approved = approverActions(req({ status: "APPROVED", refunderStatus: "DEACTIVATED", refunderActive: false }));
  assert.deepEqual([approved.revoke, approved.reassign, approved.holderGone, approved.onHold], [true, true, true, true]);
  assert.equal(approverActions(req({ requesterStatus: "ACTIVE" })).onHold, false);
  assert.equal(approverActions(req({ status: "COMPLETED", requesterStatus: "SUSPENDED" })).onHold, false, "a closed request needs nothing");
});
