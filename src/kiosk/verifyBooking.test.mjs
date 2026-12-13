// Run: node src/kiosk/verifyBooking.test.mjs   (no database, no network, no .env)
// verifyBooking.js uses import.meta.env and extensionless imports, so Vite loads it in memory
// (no server port, no config file, env files switched off).
import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  envDir: false,
  appType: "custom",
  logLevel: "silent",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const { evaluateTimeRules, judge, phnomPenhDate, formatShowDate, showWindow, RESULT } = await vite.ssrLoadModule("/src/kiosk/verifyBooking.js");

const booking = (over = {}) => ({ startsAt: "2026-12-12T19:30:00+07:00", runtimeMinutes: 120, paymentStatus: "PAID", ticketStatus: "READY", ...over });
const at = (iso) => new Date(iso);
let failed = 0;
const test = (name, fn) => {
  try {
    fn();
    console.log(`PASS  ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}\n      ${e.message.split("\n")[0]}`);
  }
};

const testAsync = async (name, fn) => {
  try {
    await fn();
    console.log(`PASS  ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}\n      ${e.message.split("\n")[0]}`);
  }
};

// show 19:30, runtime 120 -> window opens 17:30, ticket valid until 22:00 (end 21:30 + 30 min)
test("before the window (17:29:59) -> TOO_EARLY", () => assert.equal(evaluateTimeRules(booking(), at("2026-12-12T17:29:59+07:00")), RESULT.TOO_EARLY));
test("exactly 2 hours before (17:30:00) -> allowed", () => assert.equal(evaluateTimeRules(booking(), at("2026-12-12T17:30:00+07:00")), null));
test("inside the window (19:00) -> allowed", () => assert.equal(evaluateTimeRules(booking(), at("2026-12-12T19:00:00+07:00")), null));
test("exactly at the end (22:00:00) -> still allowed", () => assert.equal(evaluateTimeRules(booking(), at("2026-12-12T22:00:00+07:00")), null));
test("after the end (22:00:01) -> EXPIRED", () => assert.equal(evaluateTimeRules(booking(), at("2026-12-12T22:00:01+07:00")), RESULT.EXPIRED));
test("00:30 show on the next day, scanned 23:45 the evening before -> NOT_TODAY (window open, date differs)", () =>
  assert.equal(evaluateTimeRules(booking({ startsAt: "2026-12-13T00:30:00+07:00" }), at("2026-12-12T23:45:00+07:00")), RESULT.NOT_TODAY));
// Decision 1: the window opens at the LATER of (start - 2 h) and 00:00 of the show date.
test("date rule: 00:30 show on the next day, scanned 22:00 the evening before -> NOT_TODAY (was TOO_EARLY)", () =>
  assert.equal(evaluateTimeRules(booking({ startsAt: "2026-12-13T00:30:00+07:00" }), at("2026-12-12T22:00:00+07:00")), RESULT.NOT_TODAY));
const lateShow = (over = {}) => booking({ startsAt: "2026-12-12T00:30:00+07:00", ...over }); // 00:30 on 12 Dec
test("date rule: 23:45 on 11 Dec for a 00:30 show on 12 Dec -> NOT_TODAY", () => assert.equal(judge(lateShow(), at("2026-12-11T23:45:00+07:00")).code, RESULT.NOT_TODAY));
test("date rule: 23:59 on 11 Dec for a 00:30 show on 12 Dec -> NOT_TODAY", () => assert.equal(judge(lateShow(), at("2026-12-11T23:59:00+07:00")).code, RESULT.NOT_TODAY));
test("date rule: 00:00:00 on 12 Dec for a 00:30 show -> VALID (paid, not printed)", () => assert.equal(judge(lateShow(), at("2026-12-12T00:00:00+07:00")).code, RESULT.VALID));
test("date rule: 00:29:59 on 12 Dec for a 00:30 show -> VALID", () => assert.equal(judge(lateShow(), at("2026-12-12T00:29:59+07:00")).code, RESULT.VALID));
test("window opens at the later of start-2h and 00:00 of the show date", () => {
  assert.equal(showWindow(lateShow()).opens.toISOString(), "2026-12-11T17:00:00.000Z"); // 00:00 on 12 Dec Phnom Penh, not 22:30 on 11 Dec
  assert.equal(showWindow(booking()).opens.toISOString(), "2026-12-12T10:30:00.000Z"); // 19:30 - 2 h = 17:30 Phnom Penh
});
test("00:30 show scanned on its own date at 00:00 -> allowed", () =>
  assert.equal(evaluateTimeRules(booking({ startsAt: "2026-12-13T00:30:00+07:00" }), at("2026-12-13T00:00:00+07:00")), null));
// Decision 2: UNPAID -> EXPIRED -> ALREADY_PRINTED -> NOT_TODAY -> TOO_EARLY -> VALID
test("show tomorrow 19:30, scanned 10:00 today -> NOT_TODAY (was TOO_EARLY; NOT_TODAY now comes first)", () => {
  assert.equal(evaluateTimeRules(booking({ startsAt: "2026-12-13T19:30:00+07:00" }), at("2026-12-12T10:00:00+07:00")), RESULT.NOT_TODAY);
  assert.equal(judge(booking({ startsAt: "2026-12-13T19:30:00+07:00" }), at("2026-12-12T10:00:00+07:00")).code, RESULT.NOT_TODAY);
});
test("printed ticket scanned again: before the window or on another date -> ALREADY_PRINTED", () => {
  const printed = (over) => booking({ ticketStatus: "PRINTED", ...over });
  assert.equal(judge(printed(), at("2026-12-12T10:00:00+07:00")).code, RESULT.ALREADY_PRINTED); // before the window
  assert.equal(judge(printed({ startsAt: "2026-12-13T19:30:00+07:00" }), at("2026-12-12T10:00:00+07:00")).code, RESULT.ALREADY_PRINTED); // another date
});
test("expired ticket (status or time) -> EXPIRED, even when the date is wrong", () => {
  assert.equal(judge(booking({ ticketStatus: "EXPIRED", startsAt: "2026-12-13T19:30:00+07:00" }), at("2026-12-12T10:00:00+07:00")).code, RESULT.EXPIRED);
  assert.equal(judge(booking({ startsAt: "2026-12-01T19:30:00+07:00" }), at("2026-12-12T10:00:00+07:00")).code, RESULT.EXPIRED);
});
test("unpaid ticket -> UNPAID, even when the date is wrong", () =>
  assert.equal(judge(booking({ paymentStatus: "UNPAID", startsAt: "2026-12-13T19:30:00+07:00" }), at("2026-12-12T10:00:00+07:00")).code, RESULT.UNPAID));
test("show date in the past -> EXPIRED, not NOT_TODAY", () =>
  assert.equal(evaluateTimeRules(booking({ startsAt: "2026-12-01T19:30:00+07:00" }), at("2026-12-12T10:00:00+07:00")), RESULT.EXPIRED));
test("missing runtime uses 240 min (+30): allowed at 269 min after start, EXPIRED at 271", () => {
  const b = booking({ runtimeMinutes: undefined });
  assert.equal(showWindow(b).fallbackUsed, true);
  assert.equal(evaluateTimeRules(b, at("2026-12-12T23:59:00+07:00")), null); // start + 269 min
  assert.equal(evaluateTimeRules(b, at("2026-12-13T00:01:00+07:00")), RESULT.EXPIRED); // start + 271 min
});
test("unparseable showtime -> NOT_FOUND (never print)", () => assert.equal(judge(booking({ startsAt: "not a date" }), at("2026-12-12T19:00:00+07:00")).code, RESULT.NOT_FOUND));
test("unpaid AND too early -> UNPAID wins", () => assert.equal(judge(booking({ paymentStatus: "UNPAID" }), at("2026-12-12T10:00:00+07:00")).code, RESULT.UNPAID));
test("ticket status EXPIRED on the wrong date -> EXPIRED wins over NOT_TODAY", () =>
  assert.equal(judge(booking({ ticketStatus: "EXPIRED", startsAt: "2026-12-13T00:30:00+07:00" }), at("2026-12-12T23:45:00+07:00")).code, RESULT.EXPIRED));
test("already printed, inside the window -> ALREADY_PRINTED; too early -> ALREADY_PRINTED (was TOO_EARLY)", () => {
  assert.equal(judge(booking({ ticketStatus: "PRINTED" }), at("2026-12-12T19:00:00+07:00")).code, RESULT.ALREADY_PRINTED);
  assert.equal(judge(booking({ ticketStatus: "PRINTED" }), at("2026-12-12T10:00:00+07:00")).code, RESULT.ALREADY_PRINTED);
});
test("paid, READY, inside the window -> VALID", () => assert.equal(judge(booking(), at("2026-12-12T19:00:00+07:00")).code, RESULT.VALID));
test("date uses Asia/Phnom_Penh, not the machine zone (17:30 UTC = 00:30 next day there)", () => {
  assert.equal(phnomPenhDate(at("2026-12-12T17:30:00Z")), "2026-12-13");
  assert.equal(formatShowDate(booking({ startsAt: "2026-12-13T00:30:00+07:00" })), "13/12/2026");
});

// Decision 3: the NOT_TODAY screen never shows a literal {DATE} (rendered for real, in both languages).
for (const lang of ["en", "km"]) {
  await testAsync(`NOT_TODAY screen (${lang}) shows the date and no literal {DATE}`, async () => {
    globalThis.window = {}; // LanguageProvider reads the saved language from localStorage when a window exists
    globalThis.localStorage = { getItem: () => lang, setItem() {} };
    const React = (await import("react")).default;
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { LanguageProvider } = await vite.ssrLoadModule("/src/context/LanguageContext.jsx");
    const ErrorScreen = (await vite.ssrLoadModule("/src/kiosk/screens/ErrorScreen.jsx")).default;
    const b = booking({ startsAt: "2026-12-13T00:30:00+07:00", reference: "LCK-TEST" });
    const html = renderToStaticMarkup(React.createElement(LanguageProvider, null, React.createElement(ErrorScreen, { code: RESULT.NOT_TODAY, booking: b, onAction() {} })));
    assert.ok(!html.includes("{DATE}"), "literal {DATE} found");
    assert.ok(html.includes("13/12/2026"), "show date missing");
  });
}

await vite.close();
console.log(failed ? `\n${failed} test(s) FAILED` : "\nAll tests passed");
process.exit(failed ? 1 : 0);
