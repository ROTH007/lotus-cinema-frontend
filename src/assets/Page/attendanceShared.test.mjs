import test from "node:test";
import assert from "node:assert/strict";
import { ATT_NOTES, STATE, STATE_ORDER, attError, attErrorCodes, attNote, checkTimes, clockText, defaultTimes, flagCodes, flagShort, flagText, minutesText, stateLabel, stateRank, stateTone, toneOfVariance, varianceText } from "./attendanceShared.js";
import { hrError } from "./hrShared.js";
import { shiftError } from "./rosterShared.js";

const en = (a) => a;
const km = (a, b) => b;
const KH = /[\u1780-\u17FF]/;

test("every state, flag, note and error exists in Khmer and differs from the English", () => {
  for (const s of Object.keys(STATE)) assert.ok(KH.test(stateLabel(s, km)) && stateLabel(s, km) !== stateLabel(s, en) && stateTone(s).length > 10, s);
  for (const f of flagCodes()) assert.ok(KH.test(flagShort(f, km)) && KH.test(flagText(f, km)) && flagShort(f, en) !== flagShort(f, km), f);
  for (const k of Object.keys(ATT_NOTES)) assert.ok(KH.test(attNote(k, km)) && attNote(k, en) !== attNote(k, km), k);
  for (const c of attErrorCodes()) { assert.ok(KH.test(attError({ code: c }, km)), c); assert.ok(attError({ code: c }, en).length > 15, c); }
  assert.deepEqual([...STATE_ORDER].sort(), Object.keys(STATE).sort(), "every state is in the display order");
});

test("the new cross-feature messages reach the HR and roster dialogs in both languages", () => {
  for (const c of ["OPEN_ATTENDANCE", "HAS_ATTENDANCE"]) {
    assert.ok(KH.test(hrError({ code: c }, km)) && hrError({ code: c }, en).length > 30, c);
    assert.equal(shiftError({ code: c }, en), hrError({ code: c }, en), `${c} falls through the roster messages to the HR ones`);
  }
});

test("the provisional note says the numbers are operational and not legal advice or payroll; the ended note points to a correction", () => {
  assert.match(attNote("provisional", en), /provisional/);
  assert.match(attNote("provisional", en), /not legal advice and not payroll/);
  assert.match(attNote("ended", en), /correction/);
  assert.match(attNote("serverTime", en), /server clock/);
});

test("a late check-in after the shift has ended: the server code is explained, and a correction is the way", () => {
  assert.equal(attError({ code: "SHIFT_ENDED" }, en), attNote("ended", en));
  assert.match(attError({ code: "SHIFT_ENDED" }, en), /correction, with a reason/);
  assert.match(attError({ code: "CHECKOUT_CLOSED" }, en), /Correct the record/);
  assert.match(attError({ code: "PREVIOUS_OPEN" }, en), /Check them out/);
});

test("clock text: the day of a night shift's check-out is marked +1", () => {
  assert.equal(clockText("2026-12-28T09:05", "2026-12-28"), "09:05");
  assert.equal(clockText("2026-12-29T06:10", "2026-12-28"), "06:10 +1");
  assert.equal(clockText(null, "2026-12-28"), "—");
  assert.equal(clockText(undefined, "2026-12-28"), "—");
});

test("hours text: planned versus worked and the difference, never NaN", () => {
  assert.equal(minutesText(480, en), "8 h"); assert.equal(minutesText(485, en), "8 h 5 min"); assert.equal(minutesText(0, en), "0 h"); assert.equal(minutesText(null, en), "—");
  assert.ok(KH.test(minutesText(485, km)));
  assert.equal(varianceText(0, en), "on plan"); assert.equal(varianceText(8, en), "+8 min"); assert.equal(varianceText(-30, en), "−30 min"); assert.equal(varianceText(null, en), "");
  assert.ok(KH.test(varianceText(-30, km)) && KH.test(varianceText(0, km)));
  assert.equal(toneOfVariance(5), "text-emerald-300"); assert.equal(toneOfVariance(-5), "text-amber-300"); assert.equal(toneOfVariance(0), "text-gray-400"); assert.equal(toneOfVariance(null), "text-gray-400");
});

test("states are shown in the order that needs a person first", () => {
  assert.ok(stateRank("INCOMPLETE") < stateRank("NOT_ARRIVED") && stateRank("NOT_ARRIVED") < stateRank("PRESENT") && stateRank("PRESENT") < stateRank("ABSENT"));
  assert.equal(stateRank("nope"), 99);
});

test("the correction form checks the times like the server does", () => {
  const now = "2026-12-30T12:00";
  assert.equal(checkTimes("2026-12-28T09:05", "2026-12-28T17:10", now), null);
  assert.equal(checkTimes("2026-12-28T09:05", "", now), null, "still working is allowed");
  assert.equal(checkTimes("2026-12-28T22:00", "2026-12-29T06:10", now), null, "a night shift ends on the next day");
  assert.equal(checkTimes("", "", now), "BAD_INPUT");
  assert.equal(checkTimes("2026-12-28 09:00", "", now), "BAD_INPUT");
  assert.equal(checkTimes("2026-12-28T09:00", "noon", now), "BAD_INPUT");
  assert.equal(checkTimes("2026-12-28T17:00", "2026-12-28T09:00", now), "BAD_ORDER");
  assert.equal(checkTimes("2026-12-28T09:00", "2026-12-28T09:00", now), "BAD_ORDER");
  assert.equal(checkTimes("2026-12-31T09:00", "", now), "IN_FUTURE");
  assert.equal(checkTimes("2026-12-30T11:00", "2026-12-30T12:01", now), "IN_FUTURE");
  assert.equal(checkTimes("2026-12-28T03:00", "2026-12-28T19:00", now), null, "exactly 16 h");
  assert.equal(checkTimes("2026-12-28T03:00", "2026-12-28T19:01", now), "TOO_LONG");
  assert.equal(checkTimes("2026-12-31T22:00", "2027-01-01T06:00", "2027-01-02T00:00"), null, "across the New Year");
});

test("the correction form starts from what is recorded, else from the plan", () => {
  const shift = { date: "2026-12-28", startTime: "22:00", endDate: "2026-12-29", endTime: "06:00" };
  assert.deepEqual(defaultTimes({ ...shift, attendance: null }), { clockIn: "2026-12-28T22:00", clockOut: "2026-12-29T06:00" });
  assert.deepEqual(defaultTimes({ ...shift, attendance: { clockIn: "2026-12-28T22:12", clockOut: null } }), { clockIn: "2026-12-28T22:12", clockOut: "" }, "an open record is not given an invented check-out");
  assert.deepEqual(defaultTimes({ ...shift, attendance: { clockIn: "2026-12-28T22:12", clockOut: "2026-12-29T06:01" } }), { clockIn: "2026-12-28T22:12", clockOut: "2026-12-29T06:01" });
});
