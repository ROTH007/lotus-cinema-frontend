import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_QTY, money, homePath, cartAdd, cartSetQty, cartTotal, cartCount, salePayload, newTxnId, parseCash, changeFor, shortBy, quickCash,
  itemLabel, centsToInput, categoriesOf, categoryLabel, filterItems, outcomeUnknown, saleError, formatShop,
} from "./posShared.js";
import { takesCinema, cinemaIdFor, assignmentReady } from "./closureShared.js";

const t = (en) => en; // English
const tk = (en, km) => km; // Khmer
const popcorn = { id: 1, name: "Large Popcorn", nameKm: "ពោត", priceCents: 350, image: "x.jpg", category: "POPCORN" };
const cola = { id: 2, name: "Soft Drink", nameKm: null, priceCents: 200, category: "DRINK" };

test("money shows whole cents as dollars", () => {
  assert.equal(money(350), "$3.50");
  assert.equal(money(0), "$0.00");
  assert.equal(money(799 * 3), "$23.97");
  assert.equal(money(undefined), "$0.00");
});

test("a till account lands on /pos after login, a manager on /manager", () => {
  assert.deepEqual(["POS_STAFF", "MANAGER", "CUSTOMER", "SUPERADMIN", undefined].map(homePath), ["/pos", "/manager", "/", "/", "/"]);
});

test("cart: add, same item twice makes one line, quantity changes, zero removes", () => {
  let c = cartAdd([], popcorn);
  c = cartAdd(c, cola);
  c = cartAdd(c, popcorn);
  assert.deepEqual(c.map((l) => [l.id, l.qty]), [[1, 2], [2, 1]]);
  assert.equal(cartTotal(c), 350 * 2 + 200);
  assert.equal(cartCount(c), 3);
  c = cartSetQty(c, 1, 5);
  assert.equal(c[0].qty, 5);
  c = cartSetQty(c, 2, 0);
  assert.deepEqual(c.map((l) => l.id), [1]);
  assert.deepEqual(cartSetQty(c, 1, -1), []);
});

test("cart: quantity is held at the server's maximum, bad numbers remove, the original cart is not changed", () => {
  const c = cartAdd([], popcorn);
  assert.equal(cartSetQty(c, 1, 5000)[0].qty, MAX_QTY);
  assert.equal(cartSetQty(c, 1, 2.9)[0].qty, 2);
  assert.deepEqual(cartSetQty(c, 1, "abc"), []);
  let big = cartSetQty(c, 1, MAX_QTY);
  assert.equal(cartAdd(big, popcorn)[0].qty, MAX_QTY);
  assert.equal(c[0].qty, 1);
});

test("the sale body has item ids, quantities and cash, and no prices", () => {
  const body = salePayload(cartSetQty(cartAdd(cartAdd([], popcorn), cola), 1, 2), "abc", 1500);
  assert.deepEqual(body, { clientTxnId: "abc", items: [{ itemId: 1, qty: 2 }, { itemId: 2, qty: 1 }], tenderedCents: 1500 });
  assert.ok(!JSON.stringify(body).match(/price|cents":3|unit/i));
});

test("a new transaction id looks like a UUID and differs each time", () => {
  const a = newTxnId();
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.notEqual(a, newTxnId());
});

test("cash input: dollars and cents, nothing else", () => {
  assert.equal(parseCash("10"), 1000);
  assert.equal(parseCash("10.5"), 1050);
  assert.equal(parseCash("10.50"), 1050);
  assert.equal(parseCash("$7.5"), 750);
  assert.equal(parseCash(" 0.05 "), 5);
  assert.equal(parseCash("1,000"), 100000);
  for (const bad of ["", " ", "abc", "-5", "1.234", "1.", ".5", "1e3", "10 20", null, undefined, "9999999999"]) assert.equal(parseCash(bad), null, String(bad));
});

test("change is cash minus total, and only when the cash covers the total", () => {
  assert.equal(changeFor(750, 1000), 250);
  assert.equal(changeFor(750, 750), 0);
  assert.equal(changeFor(750, 749), null);
  assert.equal(changeFor(0, 1000), null); // nothing to pay yet
  assert.equal(changeFor(750, null), null);
  assert.equal(shortBy(750, 500), 250);
  assert.equal(shortBy(750, 1000), 0);
  assert.equal(shortBy(750, null), 0);
  assert.equal(shortBy(0, 0), 0);
});

test("quick cash: a note is usable only when it covers the total; exact is the total", () => {
  assert.deepEqual(quickCash(750).notes.map((n) => [n.cents, n.usable]), [[1000, true], [2000, true], [5000, true]]);
  assert.deepEqual(quickCash(2500).notes.map((n) => n.usable), [false, false, true]);
  assert.deepEqual(quickCash(7000).notes.map((n) => n.usable), [false, false, false]);
  assert.equal(quickCash(750).exact, 750);
  assert.equal(quickCash(0).exact, null);
  assert.deepEqual(quickCash(0).notes.map((n) => n.usable), [false, false, false]);
  assert.equal(centsToInput(1050), "10.50");
  assert.equal(parseCash(centsToInput(1050)), 1050);
});

test("item label adds the size once", () => {
  assert.equal(itemLabel("Soda", "Large"), "Soda (Large)");
  assert.equal(itemLabel("Popcorn (Small)", "SMALL"), "Popcorn (Small)");
  assert.equal(itemLabel("Soda", null), "Soda");
  assert.equal(itemLabel("Soda", ""), "Soda");
});

test("item label: size words follow the shown language; a name that already says its size is left alone", () => {
  assert.equal(itemLabel("Iced Coffee", "MEDIUM"), "Iced Coffee (Medium)");
  assert.equal(itemLabel("កាហ្វេទឹកកក", "MEDIUM", true), "កាហ្វេទឹកកក (មធ្យម)");
  assert.equal(itemLabel("ពោតលីងអំបិល (តូច)", "SMALL", true), "ពោតលីងអំបិល (តូច)");
  assert.equal(itemLabel("Coca-Cola (Regular)", "MEDIUM"), "Coca-Cola (Regular)");
  assert.equal(itemLabel("កូកា កូឡា (ធម្មតា)", "MEDIUM", true), "កូកា កូឡា (ធម្មតា)");
  assert.equal(itemLabel("Combo", "XL"), "Combo (XL)"); // a size the app has no word for is shown as stored
});

test("categories: the design's order first, unknown ones after; labels in both languages", () => {
  const items = [{ category: "SNACK" }, { category: "ZZZ" }, { category: "POPCORN" }, { category: "COMBO" }, { category: "DRINK" }, { category: "AAA" }];
  assert.deepEqual(categoriesOf(items), ["POPCORN", "DRINK", "COMBO", "SNACK", "AAA", "ZZZ"]);
  assert.equal(categoryLabel("DRINK", t), "Drinks");
  assert.equal(categoryLabel("DRINK", tk), "ភេសជ្ជៈ");
  assert.equal(categoryLabel("AAA", t), "AAA");
});

test("search and category filters, in English and Khmer names", () => {
  const items = [popcorn, cola, { id: 3, name: "Nachos", nameKm: "ណាឆូស", category: "SNACK" }];
  assert.equal(filterItems(items, "ALL", "").length, 3);
  assert.deepEqual(filterItems(items, "DRINK", "").map((i) => i.id), [2]);
  assert.deepEqual(filterItems(items, "ALL", "  POP ").map((i) => i.id), [1]);
  assert.deepEqual(filterItems(items, "ALL", "ណាឆូស").map((i) => i.id), [3]);
  assert.deepEqual(filterItems(items, "DRINK", "pop"), []);
});

test("errors: an answer we can act on is worded for the cashier, in both languages", () => {
  for (const code of ["INSUFFICIENT_CASH", "ITEM_UNAVAILABLE", "BRANCH_TEMP_CLOSED", "BRANCH_INACTIVE", "NO_CINEMA", "TXN_ID_REUSED", "BAD_ITEMS", "BAD_TENDERED", "BAD_TOTAL"]) {
    const en = saleError({ code, message: "raw" }, t);
    const km = saleError({ code, message: "raw" }, tk);
    assert.notEqual(en, "raw", code);
    assert.notEqual(km, en, code);
  }
  assert.match(saleError({ status: 429, message: "x" }, t), /Too many sales/);
  assert.match(saleError({ status: 401, message: "x" }, t), /log in again/);
  assert.match(saleError({ status: 403, message: "x" }, t), /not allowed/);
  assert.equal(saleError({ status: 400, message: "server words" }, t), "server words");
  assert.equal(saleError(null, t), "Something went wrong.");
});

test("unknown outcome: no answer or a server failure may have been recorded; a refusal was not", () => {
  assert.equal(outcomeUnknown(new TypeError("Failed to fetch")), true);
  assert.equal(outcomeUnknown({ status: 500 }), true);
  assert.equal(outcomeUnknown({ status: 503 }), true);
  for (const status of [400, 401, 403, 409, 422, 429]) assert.equal(outcomeUnknown({ status }), false, String(status));
});

test("shop time is Phnom Penh time whatever the till's own zone", () => {
  assert.equal(formatShop("2026-12-22T07:05:00.000Z"), "2026-12-22 14:05");
  assert.equal(formatShop("2026-12-22T17:30:00Z"), "2026-12-23 00:30"); // past midnight there
  assert.equal(formatShop("not a date"), "not a date");
  assert.equal(formatShop(null), "");
});

test("assignment: a till needs a cinema, a manager may have none, others never", () => {
  assert.deepEqual(["MANAGER", "POS_STAFF", "TICKET_STAFF", "CUSTOMER"].map(takesCinema), [true, true, false, false]);
  assert.equal(cinemaIdFor("POS_STAFF", "3"), 3);
  assert.equal(cinemaIdFor("MANAGER", "all"), null);
  assert.equal(cinemaIdFor("MANAGER", ""), null);
  assert.equal(cinemaIdFor("MANAGER", "2"), 2);
  assert.equal(cinemaIdFor("TICKET_STAFF", "2"), null);
  assert.equal(cinemaIdFor("CUSTOMER", "2"), null);
  assert.equal(cinemaIdFor("POS_STAFF", null), null);
  assert.equal(assignmentReady("POS_STAFF", ""), false);
  assert.equal(assignmentReady("POS_STAFF", "all"), false);
  assert.equal(assignmentReady("POS_STAFF", null), false);
  assert.equal(assignmentReady("POS_STAFF", "1"), true);
  assert.equal(assignmentReady("MANAGER", ""), true);
  assert.equal(assignmentReady("TICKET_STAFF", ""), true);
});
