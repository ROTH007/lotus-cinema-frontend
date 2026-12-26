import test from "node:test";
import assert from "node:assert/strict";
import { IDLE_MS, POLL_MS, READ_KEEP_MS, READ_MAX, describe, loadRead, markRead, nextDelay, prune, shouldPoll, summary, targetFor } from "./notificationsShared.js";

const en = (a) => a;
const km = (a, b) => b;
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m }; };
const NOW = Date.parse("2030-06-01T12:00:00Z");

test("polling: only while the tab is visible, online and used in the last 10 minutes; failures back off", () => {
  const base = { visible: true, online: true, lastActiveAt: NOW - 1000, now: NOW };
  assert.equal(shouldPoll(base), true);
  assert.equal(shouldPoll({ ...base, visible: false }), false, "a hidden tab asks nothing");
  assert.equal(shouldPoll({ ...base, online: false }), false);
  assert.equal(shouldPoll({ ...base, lastActiveAt: NOW - IDLE_MS }), false, "an idle tab asks nothing");
  assert.equal(shouldPoll({ ...base, lastActiveAt: NOW - IDLE_MS + 1 }), true);
  assert.deepEqual([0, 1, 2, 3, 9].map(nextDelay), [POLL_MS, 2 * POLL_MS, 4 * POLL_MS, 5 * 60_000, 5 * 60_000]);
});

test("where an item leads depends on the role's own screens; an unknown section leads nowhere", () => {
  assert.equal(targetFor("SUPERADMIN", { section: "CLOSURES" }), "approvals");
  assert.equal(targetFor("SUPERADMIN", { section: "POS_VOIDS" }), "pos");
  assert.equal(targetFor("SUPERADMIN", { section: "SYSTEM_STATUS" }), "status");
  assert.equal(targetFor("MANAGER", { section: "POS_VOIDS" }), "pos");
  assert.equal(targetFor("MANAGER", { section: "MY_CLOSURES" }), "locations");
  assert.equal(targetFor("MANAGER", { section: "SYSTEM_STATUS" }), null, "managers have no System Status");
  assert.equal(targetFor("POS_STAFF", { section: "POS_VOIDS" }), "voids");
  assert.equal(targetFor("CUSTOMER", { section: "POS_VOIDS" }), null);
});

test("every item type the server sends has English and Khmer wording, and a stray type is shown plainly", () => {
  const items = [
    { type: "VOID_REQUEST_PENDING", params: { receiptNo: "R-1" } },
    { type: "VOID_REFUND_READY", params: { receiptNo: "R-1", reassigned: true } },
    { type: "VOID_REASSIGNED_AWAY", params: { receiptNo: "R-1" } },
    ...["REJECTED", "REVOKED", "EXPIRED", "WITHDRAWN"].map((outcome) => ({ type: "VOID_DECIDED", params: { receiptNo: "R-1", outcome } })),
    { type: "CLOSURE_REQUEST_PENDING", params: { branch: "Aeon", action: "CLOSE_TEMP" } },
    { type: "CLOSURE_DECIDED", params: { branch: "Aeon", action: "REOPEN", outcome: "APPROVED" } },
    { type: "CLOSURE_DECIDED", params: { branch: "Aeon", action: "REOPEN", outcome: "REJECTED" } },
    { type: "SYSTEM_DB_DOWN", params: {} },
    { type: "SYSTEM_HEALTH_DEGRADED", params: {} },
    { type: "SYSTEM_SECURITY_ATTENTION", params: { event: "LOGIN_LOCKED", lastHour: 12 } },
    { type: "SYSTEM_KIOSK_OFFLINE", params: { count: 2, labels: ["Front", "Mall"] } },
    { type: "SYSTEM_KIOSK_UNKNOWN", params: { count: 1, labels: ["Old PC"] } },
    { type: "SYSTEM_RESTARTED", params: { minutes: 3 } },
  ];
  for (const it of items) {
    const a = describe(it, en), b = describe(it, km);
    assert.ok(a.title && b.title && a.title !== b.title, it.type);
    assert.ok(!/undefined|NaN|\[object/.test(JSON.stringify([a, b])), `${it.type}: ${JSON.stringify([a, b])}`);
  }
  assert.match(describe(items[1], en).detail, /handed to you/);
  assert.match(describe(items[3], en).title, /rejected/);
  assert.match(describe(items[4], en).title, /withdrawn/);
  assert.deepEqual(describe({ type: "SOMETHING_NEW", params: {} }, en), { title: "Notification", detail: "" });
});

test("read state is kept per signed-in user and per event, and a bad store or id is harmless", () => {
  const st = mem();
  let r1 = markRead(1, ["void-pending:7"], {}, st, NOW);
  assert.deepEqual(Object.keys(loadRead(1, st)), ["void-pending:7"]);
  assert.deepEqual(loadRead(2, st), {}, "another user of the same browser has their own");
  const r2 = markRead(2, ["closure-pending:3"], {}, st, NOW);
  assert.deepEqual(Object.keys(loadRead(1, st)), ["void-pending:7"], "and it does not touch the first");
  assert.deepEqual(Object.keys(r2), ["closure-pending:3"]);
  // marking again keeps the first time; a new event key is a new, unread event
  r1 = markRead(1, ["void-pending:7"], r1, st, NOW + 5000);
  assert.equal(r1["void-pending:7"], NOW);
  assert.equal(r1["void-refund:7:t2"], undefined);
  for (const bad of [0, -1, 1.5, NaN, undefined, "1"]) { assert.deepEqual(loadRead(bad, st), {}); assert.deepEqual(markRead(bad, ["x"], {}, st, NOW), {}); }
  st.setItem("lotus.notif.read.v1.9", "{not json"); assert.deepEqual(loadRead(9, st), {});
  st.setItem("lotus.notif.read.v1.9", "[1,2]"); assert.deepEqual(loadRead(9, st), {});
  assert.doesNotThrow(() => markRead(1, ["a"], {}, { setItem() { throw new Error("full"); } }, NOW), "a full or private store never breaks the bell");
});

test("old read marks are forgotten, listed ones are kept, and the store stays small", () => {
  const items = [{ key: "void-pending:7" }];
  const read = { "void-pending:7": NOW - 30 * 86400e3, "closure-approved:1": NOW - READ_KEEP_MS - 1, "closure-approved:2": NOW - 1000, junk: "x" };
  assert.deepEqual(Object.keys(prune(read, items, NOW)).sort(), ["closure-approved:2", "void-pending:7"]);
  const many = Object.fromEntries(Array.from({ length: READ_MAX + 50 }, (_, i) => [`k${i}`, NOW - i]));
  assert.equal(Object.keys(prune(many, [], NOW)).length, READ_MAX);
});

test("marking as read clears the badge but never hides what still needs action", () => {
  const items = [
    { key: "void-pending:7", kind: "action" },
    { key: "sys:DB_DOWN", kind: "action" },
    { key: "closure-approved:1", kind: "info" },
  ];
  assert.deepEqual(summary(items, {}), { unread: 3, needAction: 2 });
  const read = markRead(1, items.map((i) => i.key), {}, mem(), NOW);
  assert.deepEqual(summary(items, read), { unread: 0, needAction: 2 }, "read, yet the two action items are still counted and listed");
  // the refund is reassigned: the server issues a new key, so it is new again
  assert.deepEqual(summary([{ key: "void-refund:7:2030-06-01T13:00:00.000Z", kind: "action" }], read), { unread: 1, needAction: 1 });
});

test("HR items (HR-5b): every type has English and Khmer wording with the employee number and branch names, and nothing else; the HR role is sent to its own page", () => {
  const items = [
    { type: "HR_ACCOUNT_STILL_ACTIVE", params: { employeeNo: "LC-0007" } },
    { type: "HR_ACCOUNT_NOT_ACTIVE", params: { employeeNo: "LC-0007", accountStatus: "SUSPENDED" } },
    { type: "HR_ACCOUNT_BRANCH_DIFFERS", params: { employeeNo: "LC-0007", branch: "Aeon Mall", branchKm: "អ៊ីអន", accountBranch: "Chip Mong" } },
    { type: "HR_ATTENDANCE_INCOMPLETE", params: { employeeNo: "LC-0007", branch: "Aeon Mall", branchKm: "អ៊ីអន", shiftDate: "2030-06-01" } },
    { type: "HR_HIRED", params: { employeeNo: "LC-0007", branch: "Aeon Mall", branchKm: "អ៊ីអន" } },
    { type: "HR_ENDED", params: { employeeNo: "LC-0007", branch: null } },
    { type: "HR_TRANSFERRED", params: { employeeNo: "LC-0007", fromBranch: "Aeon Mall", toBranch: "Chip Mong", fromBranchKm: null, toBranchKm: "ជីបម៉ុង" } },
    { type: "HR_LEAVE_STARTED", params: { employeeNo: "LC-0007", branch: "Aeon Mall" } },
    { type: "HR_LEAVE_ENDED", params: { employeeNo: "LC-0007", branch: "Aeon Mall" } },
  ];
  for (const it of items) {
    for (const t of [en, km]) { const d = describe(it, t); assert.ok(d.title && d.title !== "Notification" && d.title !== "ការជូនដំណឹង", `${it.type} has its own wording`); assert.ok(d.title.includes("LC-0007"), `${it.type} names the employee by NUMBER`); assert.ok(!/undefined|null|\[object/.test(d.title + d.detail), `${it.type}: ${d.title} / ${d.detail}`); }
    assert.ok(/[\u1780-\u17FF]/.test(describe(it, km).title), `${it.type} has Khmer wording`);
  }
  assert.match(describe(items[1], en).detail, /suspended/);
  assert.match(describe(items[6], km).detail, /ជីបម៉ុង/);
  assert.equal(targetFor("HR", { section: "HR_STAFF" }), "employees");
  assert.equal(targetFor("HR", { section: "POS_VOIDS" }), null, "HR is never sent to a POS screen");
});
