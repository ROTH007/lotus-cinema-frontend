import test from "node:test";
import assert from "node:assert/strict";
import { NOTES, note, sendError } from "./telegramShared.js";

const en = (a) => a;
const km = (a, b) => b;
const KH = /[\u1780-\u17FF]/;

test("every note and every send error is in Khmer too, and says what happened without detail", () => {
  for (const k of Object.keys(NOTES)) assert.ok(KH.test(note(k, km)) && note(k, km) !== note(k, en), k);
  for (const code of ["NOT_CONFIGURED", "SEND_IN_PROGRESS", "SEND_FAILED"]) {
    assert.ok(KH.test(sendError({ code }, km)), code);
    assert.ok(sendError({ code }, en).length > 20, code);
  }
  assert.match(sendError({ code: "SEND_FAILED" }, en), /Nothing else was changed/);
  assert.match(sendError({ status: 429 }, en), /Wait a minute/);
  assert.match(sendError({ status: 403 }, en), /Superadmin/);
});

test("the notes keep the promises the server makes: per event, no customer data, restart can repeat, POS only, not a closed day", () => {
  assert.match(note("alerts", en), /once per event/);
  assert.match(note("alerts", en), /customers, receipts, reasons/);
  assert.match(note("restart", en), /After a restart/);
  assert.match(note("restart", en), /30 alerts an hour/);
  assert.match(note("report", en), /not a closed day/);
  assert.match(note("report", en), /does not include online bookings/);
  assert.match(note("notSet", en), /never in this screen/);
});

test("HR summary (HR-5b): the HR note and the last-send label exist in English and Khmer, and the note promises counts only", async () => {
  const { KIND } = await import("./telegramShared.js");
  assert.match(note("hr", en), /counts and branch names only/i);
  assert.match(note("hr", km), KH);
  assert.deepEqual(KIND["hr-summary"], ["HR summary", "សង្ខេប HR"]);
});
