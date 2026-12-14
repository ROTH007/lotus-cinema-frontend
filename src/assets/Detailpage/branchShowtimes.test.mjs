// Run: node src/assets/Detailpage/branchShowtimes.test.mjs
import assert from "node:assert/strict";
import { branchOptions } from "./branchShowtimes.js";

const show = (id, branchId, started = false) => ({ showtime_id: id, started, branch: branchId && { id: branchId } });
const ids = (o) => o.shows.map((s) => s.showtime_id);
const shows = [show(1, 7), show(2, 8), show(3, 7, true), show(4, 9), show(5, null)];

// only the active branches are passed in: 9 is switched off, 5 has no branch
const [a, b] = branchOptions([{ id: 7 }, { id: 8 }], shows);
assert.deepEqual([ids(a), ids(b)], [[1], [2]]);
// nothing upcoming at any active branch -> the page shows its message
assert.ok(branchOptions([{ id: 7 }], [show(3, 7, true), show(4, 9)]).every((o) => o.shows.length === 0));

console.log("branchShowtimes: ok");
