import test from "node:test";
import assert from "node:assert/strict";
import {
  passwordProblem, actionsFor, needsReauth, needsUsername, needsNewPassword, accountMessage, KNOWN_CODES, ACTIONS, STATUS_BADGE, EVENT_LABELS, MIN_PASSWORD, MAX_PASSWORD, eventLabel,
} from "./accountShared.js";

const KHMER = /[\u1780-\u17FF]/;
const t = (en, km) => ({ en, km });

test("password rules match the server: 15 to 128 characters counted as characters", () => {
  assert.equal(passwordProblem("a".repeat(MIN_PASSWORD)), null);
  assert.equal(passwordProblem("a".repeat(64)), null);
  assert.equal(passwordProblem("a".repeat(MAX_PASSWORD)), null);
  assert.equal(passwordProblem("a".repeat(MIN_PASSWORD - 1)), "PASSWORD_TOO_SHORT");
  assert.equal(passwordProblem("a".repeat(MAX_PASSWORD + 1)), "PASSWORD_TOO_LONG");
  assert.equal(passwordProblem("ក".repeat(15)), null, "Khmer letters count once each, not by bytes");
  assert.equal(passwordProblem("😀".repeat(15)), null, "so do characters outside the basic plane");
  assert.equal(passwordProblem(" ".repeat(20)), "PASSWORD_INVALID");
  assert.equal(passwordProblem("abc\u0000defghijklmnop"), "PASSWORD_INVALID");
  assert.equal(passwordProblem(undefined), "PASSWORD_REQUIRED");
  assert.equal(passwordProblem("Same-As-Username-1", ["same-as-username-1"]), "PASSWORD_REUSED");
});

test("the menu offers the right actions for each status, and none on your own account", () => {
  const u = (status, role = "POS_STAFF") => ({ status, role });
  assert.deepEqual(actionsFor(u("ACTIVE")), ["suspend", "reset-password", "revoke-sessions", "history", "deactivate"]);
  assert.deepEqual(actionsFor(u("SUSPENDED")), ["reactivate", "reset-password", "revoke-sessions", "history", "deactivate"]);
  assert.deepEqual(actionsFor(u("DEACTIVATED")), ["reactivate", "history"]);
  assert.deepEqual(actionsFor(u("ACTIVE"), { self: true }), []);
  assert.ok(!actionsFor(u("ACTIVE", "SUPERADMIN")).includes("reset-password"), "a Superadmin password is never reset here");
  assert.ok(actionsFor(u("ACTIVE", "SUPERADMIN")).includes("suspend"));
  assert.deepEqual(actionsFor(u("WEIRD")), ["history"], "an unknown status offers nothing destructive");
  assert.deepEqual(actionsFor(null), []);
  // destructive items last in the list, the deactivate button at the very end
  for (const s of ["ACTIVE", "SUSPENDED"]) assert.equal(actionsFor(u(s)).at(-1), "deactivate");
});

test("what each action asks for mirrors the server", () => {
  const staff = { role: "POS_STAFF", status: "ACTIVE" };
  const boss = { role: "SUPERADMIN", status: "ACTIVE" };
  const gone = { role: "POS_STAFF", status: "DEACTIVATED" };
  assert.deepEqual(["suspend", "revoke-sessions"].map((a) => needsReauth(a, staff)), [false, false]);
  assert.deepEqual(["reactivate", "deactivate", "reset-password"].map((a) => needsReauth(a, staff)), [true, true, true]);
  assert.deepEqual(["suspend", "revoke-sessions"].map((a) => needsReauth(a, boss)), [true, true], "every action on a Superadmin");
  assert.deepEqual(["deactivate", "reset-password"].map((a) => needsUsername(a, staff)), [true, true]);
  assert.equal(needsUsername("suspend", staff), false);
  assert.equal(needsUsername("reactivate", staff), false);
  assert.equal(needsUsername("reactivate", gone), true);
  assert.equal(needsNewPassword("reactivate", gone), true);
  assert.equal(needsNewPassword("reactivate", { status: "SUSPENDED" }), false);
  assert.equal(needsNewPassword("reset-password", staff), true);
});

test("every message exists in English and Khmer; unknown codes show the server's sentence", () => {
  assert.ok(KNOWN_CODES.length > 25);
  for (const code of KNOWN_CODES) {
    const m = accountMessage(code, t);
    assert.ok(m.en.length > 5, code);
    assert.ok(KHMER.test(m.km), `${code} has no Khmer text`);
    assert.ok(!KHMER.test(m.en), `${code} English contains Khmer`);
  }
  assert.equal(accountMessage({ code: "SOMETHING_NEW", message: "From the server" }, (a) => a), "From the server");
  assert.equal(accountMessage({ code: "REAUTH_FAILED" }, (a) => a), "Your own password is not right.");
  assert.equal(accountMessage("SESSION_REVOKED", (a, b) => b), "សម័យចូលរបស់អ្នកត្រូវបានបញ្ចប់។ សូមចូលម្ដងទៀត។");
});

test("labels exist in both languages: actions, statuses and history events", () => {
  for (const [k, a] of Object.entries(ACTIONS)) { assert.ok(a.en && KHMER.test(a.km), `action ${k}`); }
  for (const [k, a] of Object.entries(ACTIONS)) if (a.confirmEn) assert.ok(KHMER.test(a.confirmKm), `confirm ${k}`);
  for (const [k, b] of Object.entries(STATUS_BADGE)) assert.ok(b.en && KHMER.test(b.km), `status ${k}`);
  for (const [k, [en, km]] of Object.entries(EVENT_LABELS)) assert.ok(en && KHMER.test(km), `event ${k}`);
  assert.equal(eventLabel("NOT_A_KNOWN_EVENT", (a) => a), "NOT_A_KNOWN_EVENT");
});

test("destructive actions are marked dangerous, reactivation is not", () => {
  assert.equal(ACTIONS.reactivate.danger, false);
  for (const a of ["suspend", "deactivate", "reset-password", "revoke-sessions"]) assert.equal(ACTIONS[a].danger, true);
});
