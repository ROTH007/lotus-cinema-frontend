// Run: node src/assets/Page/branchHalls.test.mjs
import assert from "node:assert/strict";
import { hallsOf, freshRows } from "./branchHalls.js";

const halls = [{ hall_id: 11, cinema_id: 1 }, { hall_id: 22, cinema_id: 2 }, { hall_id: 12, cinema_id: 1 }];
assert.deepEqual(hallsOf(halls, { cinemaId: 1 }).map((h) => h.hall_id), [11, 12]);
assert.deepEqual(hallsOf(halls, { cinemaId: 3 }), []);
assert.deepEqual(hallsOf(halls, { cinemaId: null }), []);
assert.deepEqual(hallsOf(halls, undefined), []);
assert.deepEqual(hallsOf([{ hall_id: 1 }], { id: 2 }), []); // a backend that sends neither field

// changing branch drops the old rows, times and formats
assert.deepEqual(freshRows(hallsOf(halls, { cinemaId: 2 })), [{ hallId: 22, time: "18:30", screenType: "2D" }]);
assert.deepEqual(freshRows([]), [{ hallId: "", time: "18:30", screenType: "2D" }]);

console.log("branchHalls: ok");
