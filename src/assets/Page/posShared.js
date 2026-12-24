// Pure helpers for the staff till (/pos): money, the cart, cash and change, error wording, and receipt time.
// Everything here is whole cents. The server prices every sale again from its own catalogue; these numbers are only for display.

import { SIZE_LABELS } from "../Snacks/snackConfig.js";

export const MAX_QTY = 99;
export const MAX_CASH_CENTS = 100_000_000; // matches the server's typo guard

// 350 -> "$3.50"
export const money = (cents) => `$${(Math.round(Number(cents) || 0) / 100).toFixed(2)}`;

// Where a signed-in user lands after login.
export const homePath = (role) => (role === "MANAGER" ? "/manager" : role === "POS_STAFF" ? "/pos" : role === "HR" ? "/hr" : "/");

/* ---------------- cart: [{ id, name, nameKm, priceCents, image, qty }] ---------------- */

export function cartAdd(cart, item) {
  const at = cart.findIndex((l) => l.id === item.id);
  if (at === -1) return [...cart, { id: item.id, name: item.name, nameKm: item.nameKm || null, priceCents: item.priceCents, image: item.image || null, qty: 1 }];
  return cart.map((l, i) => (i === at ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l));
}

// qty 0 (or less) removes the line; more than MAX_QTY is held at MAX_QTY.
export function cartSetQty(cart, id, qty) {
  const n = Math.floor(Number(qty));
  if (!Number.isFinite(n) || n <= 0) return cart.filter((l) => l.id !== id);
  return cart.map((l) => (l.id === id ? { ...l, qty: Math.min(MAX_QTY, n) } : l));
}

export const cartTotal = (cart) => cart.reduce((sum, l) => sum + l.priceCents * l.qty, 0);
export const cartCount = (cart) => cart.reduce((sum, l) => sum + l.qty, 0);

// The body of POST /api/pos/sales. No prices: the server never reads them.
export const salePayload = (cart, clientTxnId, tenderedCents) => ({
  clientTxnId,
  items: cart.map((l) => ({ itemId: l.id, qty: l.qty })),
  tenderedCents,
});

export function newTxnId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // very old browsers: a v4-shaped id from Math.random is enough, the server only needs it unique per cart
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 3) | 8).toString(16);
  });
}

// "Soda" + "LARGE" -> "Soda (Large)", or "ទឹកផ្អែម (ធំ)" for a Khmer name. A name that already carries its size or ends in a bracket
// ("Popcorn (Small)", "Coca-Cola (Regular)", "ពោតលីង (តូច)") is left alone. Display only: the product record keeps SMALL / MEDIUM / LARGE.
export function itemLabel(name, size, khmer = false) {
  const raw = String(size || "").trim();
  if (!raw) return name;
  const word = SIZE_LABELS[raw.toUpperCase()];
  const low = String(name).toLowerCase();
  if (word ? low.includes(word.en.toLowerCase()) || low.includes(word.km) : low.includes(raw.toLowerCase())) return name;
  if (/\([^)]*\)\s*$/.test(name)) return name;
  return `${name} (${word ? (khmer ? word.km : word.en) : raw})`;
}

/* ---------------- cash ---------------- */

// "10", "10.5", "10.50", "$10" -> cents. Anything else (empty, negative, 3 decimals, letters, too large) -> null.
export function parseCash(text) {
  const s = String(text ?? "").trim().replace(/^\$/, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  const cents = Number(whole) * 100 + Number((frac + "00").slice(0, 2));
  return cents > MAX_CASH_CENTS ? null : cents;
}

// null while the cash does not cover the total (or there is no total yet).
export const changeFor = (totalCents, tenderedCents) =>
  totalCents > 0 && Number.isInteger(tenderedCents) && tenderedCents >= totalCents ? tenderedCents - totalCents : null;

export const shortBy = (totalCents, tenderedCents) => (totalCents > 0 && Number.isInteger(tenderedCents) && tenderedCents < totalCents ? totalCents - tenderedCents : 0);

// The quick buttons: the fixed notes, each usable only when it covers the total, plus the exact amount.
export const QUICK_NOTES = [1000, 2000, 5000];
export const quickCash = (totalCents) => ({
  exact: totalCents > 0 ? totalCents : null,
  notes: QUICK_NOTES.map((cents) => ({ cents, usable: totalCents > 0 && cents >= totalCents })),
});

// "12.5" while typing -> shown back as "12.50" once chosen from a button
export const centsToInput = (cents) => (Number.isInteger(cents) ? (cents / 100).toFixed(2) : "");

/* ---------------- catalogue ---------------- */

const CATEGORY = {
  POPCORN: { en: "Popcorn", km: "ពោតលីង" },
  DRINK: { en: "Drinks", km: "ភេសជ្ជៈ" },
  COMBO: { en: "Combos", km: "កុំបូ" },
  SNACK: { en: "Snacks", km: "នំចំណី" },
};
export const categoryLabel = (key, t) => (CATEGORY[key] ? t(CATEGORY[key].en, CATEGORY[key].km) : key);

// Known categories first in the design's order, then any other category the catalogue has.
export function categoriesOf(items) {
  const present = new Set(items.map((i) => i.category));
  const known = Object.keys(CATEGORY).filter((k) => present.has(k));
  return [...known, ...[...present].filter((k) => !CATEGORY[k]).sort()];
}

export function filterItems(items, category, query) {
  const q = String(query || "").trim().toLowerCase();
  return items.filter((i) => (category === "ALL" || i.category === category) && (!q || `${i.name} ${i.nameKm || ""}`.toLowerCase().includes(q)));
}

/* ---------------- errors ---------------- */

// A sale whose outcome we cannot know (no answer, or the server failed): it may or may not have been recorded.
export const outcomeUnknown = (e) => !e || !e.status || e.status >= 500;

// Wording for what the till can do about each refusal. The server's own message is the fallback.
export function saleError(e, t) {
  switch (e && e.code) {
    case "INSUFFICIENT_CASH": return t("The cash received is less than the total.", "ប្រាក់ដែលទទួលតិចជាងតម្លៃសរុប។");
    case "ITEM_UNAVAILABLE": return t("An item in this order is no longer for sale. Remove it and try again.", "មានទំនិញក្នុងការបញ្ជាទិញនេះលែងលក់ហើយ។ សូមដកចេញ រួចព្យាយាមម្ដងទៀត។");
    case "BRANCH_TEMP_CLOSED": return t("This branch is temporarily closed. No new sales.", "សាខានេះបិទបណ្ដោះអាសន្ន។ មិនអាចលក់ថ្មីបានទេ។");
    case "BRANCH_INACTIVE": return t("This branch is not open. No new sales.", "សាខានេះមិនបើកទេ។ មិនអាចលក់ថ្មីបានទេ។");
    case "NO_CINEMA": return t("This till account has no cinema yet. Ask a Superadmin to assign one.", "គណនីនេះមិនទាន់មានរោងភាពយន្តទេ។ សូមស្នើ Superadmin ចាត់តាំង។");
    case "TXN_ID_REUSED": return t("This sale could not be matched. Start a new order.", "មិនអាចផ្គូផ្គងការលក់នេះបានទេ។ សូមចាប់ផ្ដើមការបញ្ជាទិញថ្មី។");
    case "BAD_ITEMS":
    case "BAD_TENDERED":
    case "BAD_TOTAL": return t("The order is not valid. Check the items and the cash.", "ការបញ្ជាទិញមិនត្រឹមត្រូវ។ សូមពិនិត្យទំនិញ និងប្រាក់។");
    default: break;
  }
  if (e && e.status === 429) return t("Too many sales too quickly. Wait a moment and try again.", "លក់លឿនពេក។ សូមរង់ចាំបន្តិច រួចព្យាយាមម្ដងទៀត។");
  if (e && e.status === 401) return t("Your session ended. Please log in again.", "វគ្គចូលប្រើបានផុតកំណត់។ សូមចូលម្ដងទៀត។");
  if (e && e.status === 403) return t("Your account is not allowed to use the till.", "គណនីរបស់អ្នកមិនអាចប្រើម៉ាស៊ីនលក់បានទេ។");
  return (e && e.message) || t("Something went wrong.", "មានបញ្ហាអ្វីមួយ។");
}

/* ---------------- time ---------------- */

// The receipt and history show Phnom Penh time whatever the till's own clock zone is: "2026-12-22 14:05".
export const printReceipt = () => window.print(); // PosReceipt's print stylesheet hides everything but the receipt

export function formatShop(iso) {
  if (iso == null || iso === "") return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso || "");
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Phnom_Penh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((x) => [x.type, x.value])
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}
