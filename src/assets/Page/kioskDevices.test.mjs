// Run: node src/assets/Page/kioskDevices.test.mjs
import assert from "node:assert/strict";
import { STATUSES, filterDevices, branchFilterOptions, cinemaChoices, actionsFor, reasonOk, lockedUntilIso, errorText } from "./kioskDevices.js";

const d = (device_id, label, status, cinema_id, more) => ({ device_id, label, status, cinema_id, cinema: cinema_id && `C${cinema_id}`, ...more });
const all = [d(1, "Front desk", "ACTIVE", 1, { branch: { name: "Aeon", nameKm: "អ៊ីអន" } }), d(2, "Lobby", "NEEDS_BRANCH", null), d(3, "front 2", "REVOKED", 2)];
const ids = (f) => filterDevices(all, f).map((x) => x.device_id);

assert.deepEqual(ids({}), [1, 2, 3]);
assert.deepEqual(ids({ search: "  FRONT " }), [1, 3]);
assert.deepEqual(ids({ status: "REVOKED" }), [3]);
assert.deepEqual(ids({ branch: "1" }), [1]);
assert.deepEqual(ids({ branch: "none" }), [2]);
assert.deepEqual(ids({ branch: "2", status: "ACTIVE" }), []);

// an inactive branch is not sent by the server, so its cinema name stands in
assert.deepEqual(branchFilterOptions(all).map((o) => [o.value, o.name]), [["1", "Aeon"], ["2", "C2"]]);
assert.deepEqual(cinemaChoices([{ id: 1, cinemaId: 7 }, { id: 2, cinemaId: null }, { id: 3, cinemaId: 7 }]).map((b) => b.id), [1]);

for (const s of ["ACTIVE", "NEEDS_BRANCH", "REVOKED", "PENDING"]) assert.ok(STATUSES[s].en && STATUSES[s].km, s);

assert.deepEqual(actionsFor(all[0]), { assign: true, code: true, lock: true, unlock: false, revoke: true });
assert.deepEqual(actionsFor({ ...all[0], locked: true }), { assign: true, code: false, lock: false, unlock: true, revoke: true });
assert.equal(actionsFor(all[1]).code, false); // no branch yet
assert.ok(Object.values(actionsFor({ ...all[2], locked: true })).every((v) => v === false));

assert.equal(reasonOk(""), false);
assert.equal(reasonOk("   "), false);
assert.equal(reasonOk("x".repeat(200)), true);
assert.equal(reasonOk(`  ${"x".repeat(200)}  `), true); // the server trims too
assert.equal(reasonOk("x".repeat(201)), false);

const now = new Date("2030-06-01T12:00").getTime();
assert.equal(lockedUntilIso("2030-06-01T13:00", now), new Date(now + 3600_000).toISOString());
for (const bad of ["", "nonsense", "2030-06-01T12:00", "2030-06-01T11:59"]) assert.equal(lockedUntilIso(bad, now), null, bad);

const http = (code, message) => Object.assign(new Error(message), { status: 409, code });
assert.equal(errorText(http("ALREADY_LOCKED", "This kiosk is already locked"), false), "This kiosk is already locked");
assert.match(errorText(http("ALREADY_LOCKED", "This kiosk is already locked"), true), /ជាប់សោ/);
assert.equal(errorText(http(undefined, "Invalid token"), true), "Invalid token"); // no code: the server's text
assert.match(errorText(new TypeError("Failed to fetch"), false), /Could not reach/);

console.log("kioskDevices: ok");
