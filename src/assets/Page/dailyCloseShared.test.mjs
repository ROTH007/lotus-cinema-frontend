import test from "node:test";
import assert from "node:assert/strict";
import { BANNER, canGoNext, clampDay, dayBanner, isDay, openHeading, openLines, shiftDay, shopDayOf, signedMoney } from "./dailyCloseShared.js";

const en = (a) => a;
const km = (a, b) => b;
const money = (c) => `$${(c / 100).toFixed(2)}`;

test("the Phnom Penh day follows UTC+7, not the browser's zone", () => {
  assert.equal(shopDayOf(Date.parse("2030-06-01T16:59:59Z")), "2030-06-01", "23:59:59 local");
  assert.equal(shopDayOf(Date.parse("2030-06-01T17:00:00Z")), "2030-06-02", "midnight local, still 1 June in UTC");
  assert.equal(shopDayOf(Date.parse("2030-12-31T17:00:00Z")), "2031-01-01");
});

test("day arithmetic: month and year edges, leap day, never past today, bad input falls back", () => {
  assert.equal(shiftDay("2030-03-01", -1), "2030-02-28");
  assert.equal(shiftDay("2032-03-01", -1), "2032-02-29");
  assert.equal(shiftDay("2030-12-31", 1), "2031-01-01");
  assert.equal(shiftDay("garbage", 1), "garbage");
  assert.deepEqual(["2030-02-30", "2030-6-1", "", null, undefined, "2030-06-01"].map(isDay), [false, false, false, false, false, true]);
  assert.equal(clampDay("2030-06-09", "2030-06-02"), "2030-06-02", "a future day is brought back to today");
  assert.equal(clampDay("2030-05-09", "2030-06-02"), "2030-05-09");
  assert.equal(clampDay("", "2030-06-02"), "2030-06-02", "an empty date input falls back to today");
  assert.deepEqual([canGoNext("2030-06-01", "2030-06-02"), canGoNext("2030-06-02", "2030-06-02")], [true, false]);
});

test("a past day is never called locked or closed; today says it can still change; both are read-only wording, in English and Khmer", () => {
  const past = dayBanner(false, en), today = dayBanner(true, en);
  assert.match(past, /not expected to change/);
  assert.match(past, /not a guarantee/);
  assert.ok(!/never edited|do not change|cannot change|immutable|final/i.test(past), "no promise of immutability");
  assert.match(past, /not financially locked or closed/);
  assert.match(today, /still open/);
  assert.match(today, /can still change/);
  assert.ok(!/locked/.test(today));
  for (const [e, k] of Object.values(BANNER)) assert.ok(k && k !== e && /[\u1780-\u17FF]/.test(k));
  assert.notEqual(dayBanner(false, km), past);
});

test("outstanding items carry the time they were read (Phnom Penh), not the day on screen, and say when each began or ends", () => {
  const open = {
    asOf: "2030-06-02T03:00:00.000Z",
    pending: { count: 2, cents: 2500, oldestRequestedAt: "2030-06-01T04:00:00.000Z" },
    approvedNotRefunded: { count: 1, cents: 700, firstExpiresAt: "2030-06-02T16:59:59.999Z" },
  };
  assert.match(openHeading(open, en), /as of 2030-06-02 10:00, Phnom Penh time/);
  assert.match(openHeading(open, en), /whichever day is shown/);
  const lines = openLines(open, en, money);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /2 void request\(s\) waiting.*\$25\.00.*oldest asked 2030-06-01 11:00/);
  assert.match(lines[1], /1 approved refund\(s\) \(\$7\.00\) not paid out yet.*ends 2030-06-02 23:59/);
  assert.deepEqual(openLines({ asOf: open.asOf, pending: { count: 0 }, approvedNotRefunded: { count: 0 } }, en, money), []);
  assert.deepEqual(openLines(null, en, money), []);
  assert.ok(openLines(open, km, money).every((l) => /[\u1780-\u17FF]/.test(l) && !/undefined|NaN/.test(l)));
});

test("a negative net reads \"− $0.50\", never \"$-0.50\"", () => {
  assert.deepEqual([signedMoney(-50), signedMoney(0), signedMoney(4050), signedMoney("x")], ["− $0.50", "$0.00", "$40.50", "$0.00"]);
});
