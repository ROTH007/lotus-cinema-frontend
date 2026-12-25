// HR-4b scan screen helpers: only a Lotus card QR is ever sent, the countdown, and every message in both languages.
import test from "node:test";
import assert from "node:assert";
import { ACTION_LABEL, actionLabel, parseCardQr, scanError, scanErrorCodes, scanNote, secondsLeft } from "./scanShared.js";

const en = (a) => a, km = (a, b) => b, KH = /[\u1780-\u17FF]/;
const good = "LC1." + "A".repeat(43);

test("only a Lotus employee card QR is accepted for sending: nothing else (a ticket, a link, a number, a longer string) leaves the page", () => {
  assert.strictEqual(parseCardQr(good), good);
  assert.strictEqual(parseCardQr("LC1." + "a-_9".repeat(10) + "abc"), "LC1." + "a-_9".repeat(10) + "abc");
  for (const bad of ["", "LC1.", "LC1." + "A".repeat(42), "LC1." + "A".repeat(44), "lc1." + "A".repeat(43), "https://lotus.example/t/123", "BK-0001-XYZ", "LC1." + "A".repeat(42) + "!", " " + good, good + "\n", null, undefined, 12, {}]) assert.strictEqual(parseCardQr(bad), null, String(bad));
});

test("the countdown follows the server's expiry and never goes below zero", () => {
  const exp = "2027-03-01T08:31:00.000Z", at = (s) => Date.parse(exp) - s * 1000;
  assert.strictEqual(secondsLeft(exp, at(60)), 60); assert.strictEqual(secondsLeft(exp, at(0.2)), 1); assert.strictEqual(secondsLeft(exp, at(0)), 0); assert.strictEqual(secondsLeft(exp, at(-30)), 0);
});

test("every scan message exists in English and Khmer, and an unknown code falls back to the attendance wording or a generic line", () => {
  for (const code of scanErrorCodes()) { assert.ok(scanNote(code, en) && KH.test(scanNote(code, km)) && !KH.test(scanNote(code, en)), code); }
  for (const code of ["CARD_NOT_VALID", "NOT_EMPLOYEE_CARD", "NOTHING_TO_RECORD", "DUPLICATE_SCAN", "TICKET_EXPIRED", "TICKET_USED", "TICKET_STALE", "TICKET_INVALID", "TOO_MANY_INVALID", "CARD_NOT_CONFIGURED", "SCANS_NOT_SET_UP", "CAMERA_DENIED", "CAMERA_UNAVAILABLE", "SCAN_TIMEOUT"]) assert.ok(scanErrorCodes().includes(code), code);
  assert.strictEqual(scanError({ code: "TICKET_EXPIRED" }, en), scanNote("TICKET_EXPIRED", en));
  assert.strictEqual(scanError("CAMERA_DENIED", en), scanNote("CAMERA_DENIED", en));
  assert.strictEqual(scanError({ code: "TOO_SOON" }, en, () => "attendance words"), "attendance words");
  assert.ok(/wrong/i.test(scanError({ code: "X" }, en)) && KH.test(scanError({ code: "X" }, km)));
  assert.ok(Object.keys(ACTION_LABEL).every((a) => KH.test(actionLabel(a, km)) && actionLabel(a, en)) && actionLabel("X", en) === "");
});

import { SCANNER_PATH, afterSignIn, canUseScanner, scannerHome } from "./scanShared.js";

test("the standalone scanner is for HR, Superadmin and managers only: customers, till and ticket staff, and a signed-out visitor are not let in", () => {
  for (const r of ["HR", "SUPERADMIN", "MANAGER"]) assert.strictEqual(canUseScanner(r), true, r);
  for (const r of ["CUSTOMER", "POS_STAFF", "TICKET_STAFF", "hr", "", null, undefined, {}]) assert.strictEqual(canUseScanner(r), false, String(r));
  assert.strictEqual(SCANNER_PATH, "/staff-scanner");
});

test("Back leads each role to the screen it came from; sign-in returns only to the scanner and only for a role that may use it", () => {
  assert.strictEqual(scannerHome("HR"), "/hr"); assert.strictEqual(scannerHome("MANAGER"), "/manager"); assert.strictEqual(scannerHome("SUPERADMIN"), "/approvals?section=hr");
  assert.strictEqual(afterSignIn("/staff-scanner", "HR", "/hr"), "/staff-scanner");
  assert.strictEqual(afterSignIn("/staff-scanner", "CUSTOMER", "/"), "/");
  for (const from of ["https://evil.example", "//evil.example", "/pos", "/staff-scanner/../x", undefined, null]) assert.strictEqual(afterSignIn(from, "HR", "/hr"), "/hr", String(from));
});
