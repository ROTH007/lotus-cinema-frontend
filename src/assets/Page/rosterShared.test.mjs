import test from "node:test";
import assert from "node:assert/strict";
import { ROSTER_NOTES, WEEKDAYS, addDays, dayLabel, hoursText, mondayOf, planTimes, rosterNote, rosterWarningCodes, rosterWarningShort, rosterWarningText, shiftError, shiftErrorCodes, skipText, SKIP_TEXT, timeRange } from "./rosterShared.js";

const en = (a) => a;
const km = (a, b) => b;
const KH = /[\u1780-\u17FF]/;

test("every roster note, error, warning and skip reason exists in Khmer and differs from the English", () => {
  for (const k of Object.keys(ROSTER_NOTES)) assert.ok(KH.test(rosterNote(k, km)) && rosterNote(k, km) !== rosterNote(k, en), k);
  for (const c of shiftErrorCodes()) { assert.ok(KH.test(shiftError({ code: c }, km)), c); assert.ok(shiftError({ code: c }, en).length > 15, c); }
  for (const c of rosterWarningCodes()) { assert.ok(KH.test(rosterWarningShort({ code: c }, km)) && KH.test(rosterWarningText({ code: c }, km)), c); assert.notEqual(rosterWarningShort({ code: c }, en), c); }
  for (const c of Object.keys(SKIP_TEXT)) assert.ok(KH.test(skipText(c, km)), c);
  for (const [a, b] of WEEKDAYS) assert.ok(a.length === 3 && KH.test(b));
  assert.ok(KH.test(hoursText(90, km)) && KH.test(hoursText(120, km)));
});

test("the provisional note says warnings are not legal advice and never block", () => {
  assert.match(rosterNote("provisional", en), /provisional/);
  assert.match(rosterNote("provisional", en), /not legal advice/);
  assert.match(rosterNote("provisional", en), /never block/);
});

test("planTimes follows the server: overnight when the end is not after the start, 1 to 12 hours", () => {
  assert.deepEqual(planTimes("09:00", "17:30"), { ok: true, minutes: 510, overnight: false });
  assert.deepEqual(planTimes("22:00", "06:00"), { ok: true, minutes: 480, overnight: true });
  assert.deepEqual(planTimes("23:30", "00:30"), { ok: true, minutes: 60, overnight: true });
  assert.equal(planTimes("08:00", "20:00").ok, true);
  assert.equal(planTimes("08:00", "08:00").code, "BAD_LENGTH"); // 24 h
  assert.equal(planTimes("08:00", "08:30").code, "BAD_LENGTH");
  assert.equal(planTimes("08:00", "20:01").code, "BAD_LENGTH");
  for (const [s, e] of [["", "10:00"], ["24:00", "08:00"], ["8:00", "12:00"], ["08:60", "12:00"], [undefined, "10:00"]]) assert.equal(planTimes(s, e).code, "BAD_INPUT", `${s}-${e}`);
});

test("week and label helpers: Monday starts the week, a night shift shows +1", () => {
  assert.equal(mondayOf("2026-12-27"), "2026-12-21"); // a Sunday
  assert.equal(mondayOf("2026-12-28"), "2026-12-28");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(timeRange({ startTime: "22:00", endTime: "06:00", overnight: true }), "22:00–06:00 +1");
  assert.equal(timeRange({ startTime: "09:00", endTime: "17:00", overnight: false }), "09:00–17:00");
  assert.equal(dayLabel("2026-12-28", en), "Mon 28/12");
  assert.equal(hoursText(480, en), "8 h");
  assert.equal(hoursText(510, en), "8 h 30 min");
});

test("an unknown error falls back to the HR messages, then to a generic one", () => {
  assert.match(shiftError({ code: "SELF_RECORD" }, en), /own account/);
  assert.ok(shiftError({ code: "SOMETHING_NEW" }, en).length > 5);
});
