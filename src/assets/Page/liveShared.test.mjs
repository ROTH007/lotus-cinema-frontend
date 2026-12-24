import test from "node:test";
import assert from "node:assert/strict";
import { NOTES, OLD_AFTER_SECONDS, SCREENING, SYSTEM_LEVEL, dataAgeSeconds, isOld, note, occupancyBar, screeningMeta, screeningTitle, updatedAt } from "./liveShared.js";

const en = (a) => a;
const km = (a, b) => b;
const KH = /[\u1780-\u17FF]/;

test("the age of the data comes from the server's own clock; unknown or old data is flagged, fresh data is not", () => {
  const at = "2030-06-02T03:00:00.000Z";
  assert.equal(dataAgeSeconds(at, Date.parse(at) + 45_000), 45);
  assert.equal(dataAgeSeconds(at, Date.parse(at) - 5000), 0, "a clock a little behind never gives a negative age");
  assert.equal(dataAgeSeconds("garbage"), null);
  assert.deepEqual([isOld(0), isOld(OLD_AFTER_SECONDS), isOld(OLD_AFTER_SECONDS + 1), isOld(null)], [false, false, true, true], "no readable time counts as old, never as fresh");
  assert.equal(updatedAt(at), "10:00", "shown in Phnom Penh time");
  assert.equal(updatedAt(null), "");
});

test("screenings: every state has English and Khmer wording, an unknown state is shown as upcoming, titles follow the language", () => {
  assert.deepEqual(Object.keys(SCREENING).sort(), ["ENDED", "STARTED", "UPCOMING"]);
  for (const s of Object.values(SCREENING)) assert.ok(s.en && KH.test(s.km) && s.cls);
  assert.equal(screeningMeta("SOMETHING_NEW"), SCREENING.UPCOMING);
  assert.equal(screeningTitle({ title: "Alpha", titleKm: "អាល់ហ្វា" }, true), "អាល់ហ្វា");
  assert.equal(screeningTitle({ title: "Alpha", titleKm: "អាល់ហ្វា" }, false), "Alpha");
  assert.equal(screeningTitle({ title: "Alpha", titleKm: null }, true), "Alpha", "no Khmer title: the English one");
  assert.deepEqual([0, 39, 40, 79, 80, 100].map(occupancyBar), ["bg-amber-500", "bg-amber-500", "bg-sky-500", "bg-sky-500", "bg-emerald-500", "bg-emerald-500"]);
});

test("the notes say POS and online are separate and never added, that unavailable is not zero, and that process-local figures reset; all in Khmer too", () => {
  assert.match(note("separate", en), /not added together/);
  assert.match(note("separate", en), /nothing is counted twice/);
  assert.match(note("online", en), /confirmed and paid/);
  assert.match(note("online", en), /pending are not revenue/);
  assert.match(note("online", en), /day the booking was created/);
  assert.match(note("unavailable", en), /not zero/);
  assert.match(note("tills", en), /starts again from zero/);
  for (const k of Object.keys(NOTES)) assert.ok(KH.test(note(k, km)) && note(k, km) !== note(k, en), k);
  assert.deepEqual(Object.keys(SYSTEM_LEVEL).sort(), ["attention", "critical", "ok"]);
  for (const s of Object.values(SYSTEM_LEVEL)) assert.ok(s.en && KH.test(s.km));
});
