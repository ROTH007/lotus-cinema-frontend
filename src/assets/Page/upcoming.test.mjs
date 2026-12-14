// Run: node src/assets/Page/upcoming.test.mjs
import assert from "node:assert/strict";
import { loadUpcoming, upcomingOn, upcomingBanners } from "./upcoming.js";

const show = (show_date, started) => ({ show_date, started });
const details = {
  1: [show("2026-01-01", true), show("2026-01-02", false)], // upcoming tomorrow only
  2: [show("2026-01-01", true)], // everything started
  3: [], // coming soon
  4: [show("2026-01-01", false), show("2026-01-01", true)],
};
const api = (ids, extra = {}) => ({
  list: async () => ids.map((id) => ({ id, status: "NOW_SHOWING", ...extra[id] })),
  get: async (id) => {
    if (!details[id]) throw new Error("down");
    return { showtimes: details[id] };
  },
});

const up = await loadUpcoming(api([1, 2, 3, 4, 5]));
const all = [1, 2, 3, 4, 5].map((id) => ({ id, status: id === 3 ? "COMING_SOON" : "NOW_SHOWING" }));
assert.deepEqual(upcomingOn(all, up, "2026-01-01").map((m) => m.id), [4, 5]);
assert.equal(upcomingOn(all, up, "2026-01-01")[0].showCount, 1);
assert.deepEqual(upcomingBanners(all, up).map((m) => m.id), [1, 3, 4, 5]);
assert.equal(up.any, true);
assert.equal((await loadUpcoming(api([2, 3]))).any, false);
assert.equal((await loadUpcoming(api([2, 9], { 9: { status: "ARCHIVED" } }))).any, false);

console.log("upcoming: ok");
