import test from "node:test";
import assert from "node:assert/strict";
import { ACCOUNT_ROLE, ACCOUNT_STATUS, DEPARTMENTS, NOTES, STATUS, TYPES, branchName, branchValue, displayName, hrError, label, note, pages, statusLabel, warningShort, warningText } from "./hrShared.js";

const en = (a) => a;
const km = (a, b) => b;
const KH = /[\u1780-\u17FF]/;
const branches = [{ cinemaId: 1, name: "Aeon Mall", nameKm: "អ៊ីអន" }, { cinemaId: 2, name: "Chip Mong", nameKm: null }];

test("every label, note, warning and error message exists in Khmer and differs from the English", () => {
  for (const map of [DEPARTMENTS, TYPES, ACCOUNT_ROLE, ACCOUNT_STATUS]) for (const k of Object.keys(map)) assert.ok(KH.test(label(map, k, km)) && label(map, k, km) !== label(map, k, en), k);
  for (const k of Object.keys(STATUS)) assert.ok(KH.test(statusLabel(k, km)), k);
  for (const k of Object.keys(NOTES)) assert.ok(KH.test(note(k, km)) && note(k, km) !== note(k, en), k);
  const warnings = [{ code: "ACCOUNT_STILL_ACTIVE" }, { code: "ACCOUNT_NOT_ACTIVE", accountStatus: "SUSPENDED" }, { code: "ACCOUNT_BRANCH_DIFFERS", accountCinemaId: 1, assignmentCinemaId: 2 }];
  for (const w of warnings) { assert.ok(KH.test(warningText(w, km, true, branches)), w.code); assert.ok(KH.test(warningShort(w, km)), w.code); assert.notEqual(warningText(w, en, false, branches), warningText(w, km, true, branches)); }
  for (const code of ["NOT_FOUND", "SELF_RECORD", "ACCOUNT_NOT_LINKABLE", "ACCOUNT_ALREADY_LINKED", "ACCOUNT_NEEDS_SUPERADMIN", "ACCOUNT_NOT_FOUND", "EMPLOYEE_ALREADY_LINKED", "NOT_LINKED", "ALREADY_ENDED", "SAME_DAY_TRANSFER",
    "SAME_BRANCH", "CORRECTION_WINDOW", "BRANCH_NOT_FOUND", "NO_CURRENT_ASSIGNMENT", "CONFLICT", "HR_RULE", "HR_NOT_SET_UP", "OUT_OF_SCOPE", "USE_END"]) {
    assert.ok(KH.test(hrError({ code }, km)), code);
    assert.ok(hrError({ code }, en).length > 15, code);
  }
});

test("the branch-differs warning names both branches, in the reader's language, and says the sign-in keeps the account's cinema", () => {
  const w = { code: "ACCOUNT_BRANCH_DIFFERS", accountCinemaId: 1, assignmentCinemaId: 2 };
  assert.match(warningText(w, en, false, branches), /assignment \(Chip Mong\).*account's cinema \(Aeon Mall\).*keeps the account's cinema/);
  assert.match(warningText(w, km, true, branches), /Chip Mong/);
  assert.match(warningText(w, km, true, branches), /អ៊ីអន/);
  assert.match(warningText({ ...w, assignmentCinemaId: null }, en, false, branches), /\(Head office\)/);
});

test("errors: the server's own sentence for bad input, plain wording for known codes, and the generic mapping otherwise", () => {
  assert.equal(hrError({ code: "BAD_INPUT", message: "Position must be 2 to 80 characters." }, en), "Position must be 2 to 80 characters.");
  assert.match(hrError({ code: "SAME_DAY_TRANSFER" }, en), /Correct current assignment/);
  assert.match(hrError({ code: "CORRECTION_WINDOW" }, en), /only on the day it was entered/);
  assert.match(hrError({ code: "SELF_RECORD" }, en), /Ask a Superadmin/);
  assert.match(hrError({ status: 403 }, en), /Superadmin/);
  assert.match(hrError({}, en), /Could not reach the server/);
});

test("small helpers: branch names, head office, display name, paging, branch select values", () => {
  assert.equal(branchName(branches[0], en, false), "Aeon Mall");
  assert.equal(branchName(branches[0], km, true), "អ៊ីអន");
  assert.equal(branchName(branches[1], km, true), "Chip Mong", "no Khmer name: the English one");
  assert.equal(branchName(null, en, false), "Head office");
  assert.equal(displayName({ fullName: "Chan Dara", fullNameKm: "ចាន់" }, true), "ចាន់");
  assert.equal(displayName({ fullName: "Chan Dara", fullNameKm: null }, true), "Chan Dara");
  assert.deepEqual([pages(0), pages(25), pages(26), pages(100)], [1, 1, 2, 4]);
  assert.deepEqual([branchValue("head"), branchValue("2")], [null, 2]);
});

test("the notes keep the promises the server makes", () => {
  assert.match(note("linking", en), /never changes the account's role, cinema, status or password/);
  assert.match(note("history", en), /never edited or deleted/);
  assert.match(note("private", en), /never written into the history/);
  assert.match(note("endFinal", en), /final/);
});

test("History: every named HR event has an English and a Khmer label, unknown ones fall back, and the automatic branch reason is translated", async () => {
  const { EVENT_LABELS, eventLabel, reasonLabel } = await import("./hrShared.js");
  const en = (a, b) => a, km = (a, b) => b;
  for (const k of ["HR_PRIVATE_VIEWED", "HR_PHOTO_SET", "HR_CARD_ISSUED", "HR_CARD_PRINTED", "HR_CARD_REISSUED", "HR_CARD_REVOKED", "HR_SHIFTS_CREATED", "HR_EMPLOYEE_CREATED"]) {
    assert.ok(EVENT_LABELS[k], k);
    assert.ok(/[\u1780-\u17FF]/.test(eventLabel(k, km)) && !/[\u1780-\u17FF]/.test(eventLabel(k, en)), k);
  }
  for (const [k, [a, b]] of Object.entries(EVENT_LABELS)) assert.ok(a && /[\u1780-\u17FF]/.test(b), `${k} has both languages`);
  assert.strictEqual(eventLabel("HR_SOMETHING_NEW", en), "something new");
  assert.ok(/[\u1780-\u17FF]/.test(reasonLabel("Hired", km)) && reasonLabel("Hired", en) === "Hired");
  assert.strictEqual(reasonLabel("Moved to be nearer home", km), "Moved to be nearer home");
});
