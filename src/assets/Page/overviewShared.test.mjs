// HR-5a screen helpers: zero versus "not available", one row per branch, what needs attention, and every note in both languages.
import test from "node:test";
import assert from "node:assert";
import { NOTES, ON_DUTY_ZERO, attentionRows, branchLabel, branchRows, dutyTone, n, note, scannerTotal } from "./overviewShared.js";

const en = (a) => a, km = (a, b) => b, KH = /[\u1780-\u17FF]/;
const branches = [{ cinemaId: 1, name: "Aeon", nameKm: "អ៊ីអន" }, { cinemaId: 2, name: "Chip Mong", nameKm: null }, { cinemaId: 3, name: "Sen Sok" }];

test("a figure that could not be read is a dash, a real zero stays 0", () => {
  assert.strictEqual(n(null), "—"); assert.strictEqual(n(undefined), "—"); assert.strictEqual(n(0), 0); assert.strictEqual(n(7), 7);
  assert.strictEqual(scannerTotal(null), null); assert.strictEqual(scannerTotal({ recordedIn: 0, recordedOut: 0, notValid: 0, refused: 0, nothingToRecord: 0 }), 0);
  assert.strictEqual(scannerTotal({ recordedIn: 3, recordedOut: 2, notValid: 1, refused: 0, nothingToRecord: 4 }), 10);
});

test("one row per branch of the scope: a quiet branch is a row of zeros, an unknown id is still shown, branch order is kept", () => {
  const rows = branchRows(branches, [{ cinemaId: 3, onDuty: 4, late: 1 }, { cinemaId: 1, onDuty: 2 }], ON_DUTY_ZERO);
  assert.deepStrictEqual(rows.map((r) => [r.cinemaId, r.onDuty, r.late, r.notArrived]), [[1, 2, 0, 0], [2, 0, 0, 0], [3, 4, 1, 0]]);
  assert.deepStrictEqual(branchRows(null, [{ cinemaId: 9, onDuty: 1 }, { cinemaId: 4, onDuty: 2 }], ON_DUTY_ZERO).map((r) => r.cinemaId), [4, 9], "no branch list: the branches that have figures, in order");
  assert.deepStrictEqual(branchRows(branches, null, ON_DUTY_ZERO).map((r) => r.onDuty), [0, 0, 0]);
});

test("branch names follow the language and fall back safely", () => {
  assert.strictEqual(branchLabel(branches, 1, en, false), "Aeon"); assert.strictEqual(branchLabel(branches, 1, km, true), "អ៊ីអន");
  assert.strictEqual(branchLabel(branches, 2, km, true), "Chip Mong", "no Khmer name: the English one");
  assert.strictEqual(branchLabel(branches, 9, en, false), "Branch 9"); assert.ok(KH.test(branchLabel(null, 9, km, true)));
});

test("needs attention: counts, unreadable figures stay null (not 0), branches without a shift are named, and each row says where it leads", () => {
  const rows = attentionRows({ accounts: 2, incompleteRecords: 0, withoutPhoto: null, withoutCard: 5, branchesWithoutShiftTomorrow: [2, 3] }, en, branches, false);
  const by = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.deepStrictEqual([by.accounts.value, by.accounts.bad, by.accounts.go], [2, true, "attention"]);
  assert.deepStrictEqual([by.incomplete.value, by.incomplete.bad, by.incomplete.go], [0, false, "attendance"]);
  assert.strictEqual(by.photo.value, null, "unreadable: null, so the screen shows \"not available\""); assert.strictEqual(by.photo.bad, false);
  assert.deepStrictEqual([by.card.value, by.card.bad], [5, true]);
  assert.deepStrictEqual([by.shifts.value, by.shifts.names, by.shifts.go], [2, ["Chip Mong", "Sen Sok"], "roster"]);
  assert.strictEqual(attentionRows({ accounts: 0, incompleteRecords: 0, withoutPhoto: 0, withoutCard: 0, branchesWithoutShiftTomorrow: null }, en, branches).find((r) => r.key === "shifts").value, null);
  assert.deepStrictEqual(attentionRows(null, en, branches), []);
  assert.ok(attentionRows({ accounts: 1, incompleteRecords: 1, withoutPhoto: 1, withoutCard: 1, branchesWithoutShiftTomorrow: [] }, km, branches, true).every((r) => KH.test(r.label)), "every label has Khmer");
});

test("every note exists in English and Khmer; only the figures that need a person's eye are coloured", () => {
  for (const k of Object.keys(NOTES)) { assert.ok(note(k, en).length > 10, k); assert.ok(KH.test(note(k, km)), `${k} has Khmer`); }
  assert.strictEqual(dutyTone("onDuty", 3), "text-emerald-300"); assert.strictEqual(dutyTone("incomplete", 1), "text-red-300"); assert.strictEqual(dutyTone("notArrived", 2), "text-amber-300");
  assert.strictEqual(dutyTone("incomplete", 0), "", "zero is not coloured as a problem"); assert.strictEqual(dutyTone("finished", 5), "");
});
