// Run: node src/assets/Page/saveError.test.mjs
import assert from "node:assert/strict";
import { saveError, SAVE_FAILED } from "./saveError.js";

const http = (message) => Object.assign(new Error(message), { status: 409 });
assert.equal(saveError(http("ម៉ោងនេះជាន់គ្នា")), "ម៉ោងនេះជាន់គ្នា");
assert.equal(saveError(http("Something went wrong")), SAVE_FAILED); // the server sent no message
assert.equal(saveError(new TypeError("Failed to fetch")), SAVE_FAILED);

console.log("saveError: ok");
