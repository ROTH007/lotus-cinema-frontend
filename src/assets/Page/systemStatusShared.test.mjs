import test from "node:test";
import assert from "node:assert";
import { KIOSK_STATES, kioskState, TILL_ACTIVITY, tillActivity, age, uptime, ms, pct, healthChecks, overallTone, eventName, loadError, ATTENTION, PROCESS_NOTE, ACTIVITY_NOTE, CONNECTION_NOTE } from "./systemStatusShared.js";

const en = (a) => a;
const km = (a, b) => b;

test("every kiosk state and till activity has English and Khmer wording, a style and a hint", () => {
  for (const [k, v] of [...Object.entries(KIOSK_STATES), ...Object.entries(TILL_ACTIVITY)]) {
    assert.ok(v.en && v.km && v.cls && v.hint[0] && v.hint[1], k);
  }
  assert.deepStrictEqual(Object.keys(KIOSK_STATES).sort(), ["INACTIVE", "LOCKED", "OFFLINE", "ONLINE", "STALE", "UNKNOWN"]);
  assert.match(KIOSK_STATES.UNKNOWN.en, /update required/i, "an old agent says what to do, not just Offline");
  assert.strictEqual(kioskState("SOMETHING_NEW"), KIOSK_STATES.OFFLINE, "an unknown state is shown as offline, never as online");
  assert.strictEqual(tillActivity("SOMETHING_NEW"), TILL_ACTIVITY.QUIET);
});

test("the three explanations say what the numbers are not", () => {
  assert.match(PROCESS_NOTE[0], /start again from zero when the server restarts/);
  assert.match(ACTIVITY_NOTE[0], /does not measure connectivity/);
  assert.match(CONNECTION_NOTE[0], /does not say the printer or the scanner works/);
  for (const n of [PROCESS_NOTE, ACTIVITY_NOTE, CONNECTION_NOTE]) assert.ok(n[1].length > 20);
});

test("ages and uptimes read naturally, in both languages", () => {
  assert.strictEqual(age(null, en), "never");
  assert.strictEqual(age(2, en), "just now");
  assert.strictEqual(age(42, en), "42 s ago");
  assert.strictEqual(age(180, en), "3 min ago");
  assert.strictEqual(age(5400, en), "1.5 h ago");
  assert.strictEqual(age(172800, en), "2 days ago");
  assert.strictEqual(age(42, km), "42 វិនាទីមុន");
  assert.strictEqual(uptime(30, en), "30 s");
  assert.strictEqual(uptime(3725, en), "1 h 2 min");
  assert.strictEqual(uptime(200000, en), "2 days 7 h");
  assert.strictEqual(uptime(null, en), "—");
  assert.strictEqual(ms(null), "—");
  assert.strictEqual(ms(250), "250 ms");
  assert.strictEqual(ms(5000), "> 5000 ms", "the last bucket is a lower bound");
  assert.strictEqual(pct(0), "0%");
});

test("health: database down or account security missing is bad; a sweep that is not used is neutral; starting is a warning", () => {
  const good = { db: "up", dbPingMs: 3, accountSecurity: "ready", sweep: "n/a" };
  assert.strictEqual(overallTone(good), "ok");
  assert.deepStrictEqual(healthChecks(good).map((c) => c.tone), ["ok", "ok", "none"]);
  assert.strictEqual(overallTone({ ...good, db: "down" }), "bad");
  assert.strictEqual(overallTone({ ...good, accountSecurity: "missing" }), "bad");
  assert.strictEqual(overallTone({ ...good, accountSecurity: "unknown" }), "warn");
  assert.strictEqual(overallTone({ ...good, sweep: "starting" }), "warn");
  assert.strictEqual(overallTone({ ...good, sweep: "failing" }), "bad");
  assert.strictEqual(overallTone({ ...good, sweep: "something-new" }), "warn", "an unknown value is never shown as fine");
  assert.deepStrictEqual(healthChecks(null), []);
});

test("security events: known actions are worded, unknown ones show their code, attention texts exist in both languages", () => {
  assert.strictEqual(eventName("LOGIN_LOCKED", en), "Locked after wrong passwords");
  assert.strictEqual(eventName("ACCESS_DENIED", en), "Access denied (wrong role)");
  assert.strictEqual(eventName("SOMETHING_NEW", en), "SOMETHING_NEW");
  assert.ok(eventName("ACCESS_DENIED", km) !== "ACCESS_DENIED");
  for (const [code, [e, k]] of Object.entries(ATTENTION)) assert.ok(e && k, code);
});

test("the screen's own errors are explained, never a raw message or a stack", () => {
  assert.match(loadError({ status: 401 }, en), /session ended/);
  assert.match(loadError({ status: 403 }, en), /Superadmin/);
  assert.match(loadError({ status: 429 }, en), /Too many/);
  assert.match(loadError({ status: 503 }, en), /cannot reach its database/);
  assert.match(loadError({}, en), /Could not reach the server/);
  assert.match(loadError({ status: 500, message: "Internal server error" }, en), /Internal server error/);
  assert.strictEqual(loadError(null, en), "");
  assert.ok(loadError({ status: 503 }, km).length > 20);
});
