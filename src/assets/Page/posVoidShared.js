// Pure helpers for POS voids: status wording and colours, who may do what to a request, error wording and dates.
// No React here, so they are tested alone (posVoidShared.test.mjs). The server decides everything again on every call;
// these only choose what to show.
import { formatShop } from "./posShared.js";

export const REASON_MIN = 10;
export const REASON_MAX = 500;
export const NOTE_MIN = 5;
export const NOTE_MAX = 500;
export const REQUEST_WINDOW_MS = 24 * 3600 * 1000; // a cashier can ask within a day of the sale

// The state of one void request.
export const REQUEST_STATUS = {
  PENDING: { en: "Waiting for a manager", km: "រង់ចាំអ្នកគ្រប់គ្រង", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  APPROVED: { en: "Approved: refund the cash", km: "បានយល់ព្រម៖ សងប្រាក់វិញ", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  REJECTED: { en: "Rejected", km: "បានបដិសេធ", cls: "bg-red-500/15 text-red-300 border-red-500/30" },
  CANCELLED: { en: "Cancelled", km: "បានលុបចោល", cls: "bg-gray-700/50 text-gray-300 border-gray-600/40" },
  REVOKED: { en: "Approval withdrawn", km: "បានដកការយល់ព្រម", cls: "bg-gray-700/50 text-gray-300 border-gray-600/40" },
  EXPIRED: { en: "Approval expired", km: "ការយល់ព្រមផុតកំណត់", cls: "bg-gray-700/50 text-gray-300 border-gray-600/40" },
  WITHDRAWN: { en: "Closed by a manager", km: "អ្នកគ្រប់គ្រងបានបិទ", cls: "bg-gray-700/50 text-gray-300 border-gray-600/40" },
  COMPLETED: { en: "Refunded", km: "បានសងប្រាក់វិញ", cls: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
};

// The void state of a sale as the sales list reports it (voidStatus). NONE shows nothing.
export const SALE_VOID = {
  PENDING_APPROVAL: { en: "Void pending", km: "រង់ចាំលុប", cls: REQUEST_STATUS.PENDING.cls },
  AWAITING_REFUND: { en: "Refund approved", km: "អនុម័តសងប្រាក់", cls: REQUEST_STATUS.APPROVED.cls },
  VOIDED: { en: "Voided", km: "បានលុប", cls: REQUEST_STATUS.COMPLETED.cls },
};

export const isOpen = (r) => r.status === "PENDING" || r.status === "APPROVED";

// A cashier may ask for a void of a sale that is still paid, has no void under way, and is under 24 hours old.
export function canRequestVoid(sale, now = Date.now()) {
  if (!sale || sale.status !== "PAID" || sale.voidStatus !== "NONE") return false;
  const at = Date.parse(sale.createdAt);
  return Number.isFinite(at) && now - at <= REQUEST_WINDOW_MS;
}

// Why a sale cannot be voided from the till, for the tooltip next to a disabled button; null when it can.
export function voidBlockedReason(sale, t, now = Date.now()) {
  if (!sale) return null;
  if (sale.status === "VOIDED" || sale.voidStatus === "VOIDED") return t("Already voided and refunded.", "បានលុប និងសងប្រាក់រួចហើយ។");
  if (sale.voidStatus === "PENDING_APPROVAL") return t("A void request is waiting for a manager.", "សំណើលុបកំពុងរង់ចាំអ្នកគ្រប់គ្រង។");
  if (sale.voidStatus === "AWAITING_REFUND") return t("Approved: open Voids to hand back the cash.", "បានយល់ព្រម៖ បើកផ្នែកលុប ដើម្បីសងប្រាក់វិញ។");
  if (!canRequestVoid(sale, now)) return t("Older than 24 hours: ask a manager.", "លើសពី 24 ម៉ោង៖ សូមសួរអ្នកគ្រប់គ្រង។");
  return null;
}

// Does a trimmed reason or note fit the server's bounds?
export const reasonOk = (text) => {
  const n = String(text || "").trim().length;
  return n >= REASON_MIN && n <= REASON_MAX;
};
export const noteOk = (text) => {
  const n = String(text || "").trim().length;
  return n >= NOTE_MIN && n <= NOTE_MAX;
};

// What the signed-in cashier can do with a request in their list.
//   confirm: they hold the approved refund and must hand the cash back
//   cancel:  their own request is still waiting for a manager
export function cashierActions(r, userId) {
  const mine = r.requestedBy && r.requestedBy.id === userId;
  const holder = r.refunder && r.refunder.id === userId;
  return {
    confirm: r.status === "APPROVED" && holder,
    cancel: r.status === "PENDING" && mine,
    handedToMe: !!(r.assignedTo && r.assignedTo.id === userId && !mine),
    handedAway: !!(mine && r.assignedTo && r.assignedTo.id !== userId),
  };
}

// What an approver can do with a request. `stranded`: the cashier who asked is no longer POS_STAFF at this cinema.
// `onHold`: the cashier's account is suspended or deactivated (they are still a member, so it is not "stranded"): approvers
// reject, revoke or reassign; an approval would hand a refund to someone who cannot complete it, so Approve is not offered.
const onHoldStatus = (s) => !!s && s !== "ACTIVE";
export function approverActions(r) {
  const stranded = r.requesterActive === false;
  return {
    approve: r.status === "PENDING" && !onHoldStatus(r.requesterStatus),
    onHold: isOpen(r) && (onHoldStatus(r.requesterStatus) || (r.status === "APPROVED" && onHoldStatus(r.refunderStatus))),
    reject: r.status === "PENDING",
    revoke: r.status === "APPROVED",
    reassign: r.status === "APPROVED",
    withdraw: isOpen(r) && stranded,
    stranded: isOpen(r) && stranded,
    holderGone: r.status === "APPROVED" && r.refunderActive === false,
  };
}

// The queue: what needs an approver first (waiting for a decision), then approved refunds still not paid, newest first.
export function sortQueue(requests) {
  const rank = (r) => (r.status === "PENDING" ? 0 : 1);
  return [...requests].filter(isOpen).sort((a, b) => rank(a) - rank(b) || b.id - a.id);
}

// "2h 15m left" / "ended" until the approval runs out (the end of the shop day).
export function timeLeft(expiresAt, now = Date.now(), t = (en) => en) {
  const end = Date.parse(expiresAt);
  if (!Number.isFinite(end)) return "";
  const ms = end - now;
  if (ms <= 0) return t("ended", "ផុតកំណត់");
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  return h > 0 ? t(`${h}h ${m % 60}m left`, `នៅសល់ ${h}ម៉ោង ${m % 60}នាទី`) : t(`${m}m left`, `នៅសល់ ${m}នាទី`);
}

export const when = (iso) => formatShop(iso);

// The wording for each refusal the void routes can give; the server's own message is the fallback.
export function voidError(e, t) {
  switch (e && e.code) {
    case "BAD_REASON": return t("Give a reason of 10 to 500 characters.", "សូមបញ្ជាក់ហេតុផល ១០ ដល់ ៥០០ តួអក្សរ។");
    case "NOTE_REQUIRED": return t("A note of 5 to 500 characters is required.", "ត្រូវការកំណត់ចំណាំ ៥ ដល់ ៥០០ តួអក្សរ។");
    case "TOO_OLD": return t("A void can only be requested within 24 hours of the sale. Ask a manager.", "អាចស្នើលុបបានក្នុងរយៈពេល 24 ម៉ោងបន្ទាប់ពីលក់។ សូមសួរអ្នកគ្រប់គ្រង។");
    case "ALREADY_VOIDED": return t("This sale was already voided and refunded.", "ការលក់នេះត្រូវបានលុប និងសងប្រាក់រួចហើយ។");
    case "VOID_PENDING": return t("This sale already has an open void request.", "ការលក់នេះមានសំណើលុបកំពុងដំណើរការរួចហើយ។");
    case "NOT_FOUND": return t("Not found, or not yours to handle.", "រកមិនឃើញ ឬមិនមែនជាទំនួលខុសត្រូវរបស់អ្នក។");
    case "NOT_PENDING": return t("Only a request still waiting can be cancelled.", "អាចលុបចោលបានតែសំណើដែលកំពុងរង់ចាំប៉ុណ្ណោះ។");
    case "ALREADY_DECIDED": return t("Someone decided it first. The list was refreshed.", "មានអ្នកផ្សេងសម្រេចរួចហើយ។ បានធ្វើបច្ចុប្បន្នភាពបញ្ជី។");
    case "NOT_APPROVED": return t("This refund is not approved any more.", "ការសងប្រាក់នេះមិនត្រូវបានអនុម័តទៀតទេ។");
    case "APPROVAL_EXPIRED": return t("The approval ran out at the end of the shop day. Ask again.", "ការយល់ព្រមផុតកំណត់នៅចុងថ្ងៃលក់។ សូមស្នើម្ដងទៀត។");
    case "SELF_DECISION": return t("You cannot decide your own request.", "អ្នកមិនអាចសម្រេចសំណើរបស់ខ្លួនឯងបានទេ។");
    case "NOT_STRANDED": return t("The cashier is still here: reject, revoke or reassign instead.", "អ្នកគិតលុយនៅទីនេះនៅឡើយ៖ សូមបដិសេធ ដកការយល់ព្រម ឬប្ដូរអ្នកទទួលខុសត្រូវ។");
    case "NOT_OPEN": return t("Only a request that is still open can be withdrawn.", "អាចបិទបានតែសំណើដែលនៅបើកប៉ុណ្ណោះ។");
    case "CASH_STATUS_UNCERTAIN": return t("Confirm that no cash has been handed to the customer yet. If you are not sure, find out first.", "សូមបញ្ជាក់ថាមិនទាន់បានប្រគល់ប្រាក់ដល់អតិថិជននៅឡើយ។ បើមិនច្បាស់ សូមពិនិត្យមុន។");
    case "BAD_ASSIGNEE": return t("The refund can only go to another cashier of the same cinema.", "អាចប្រគល់ការសងប្រាក់បានតែទៅអ្នកគិតលុយផ្សេងនៅរោងភាពយន្តដូចគ្នា។");
    case "SAME_ASSIGNEE": return t("That cashier already holds this refund.", "អ្នកគិតលុយនោះកំពុងកាន់ការសងប្រាក់នេះរួចហើយ។");
    case "CHANGED": return t("This request changed at the same moment. The list was refreshed.", "សំណើនេះបានប្ដូរក្នុងពេលតែមួយ។ បានធ្វើបច្ចុប្បន្នភាពបញ្ជី។");
    case "NOT_ALLOWED": return t("You are not allowed to do this.", "អ្នកមិនត្រូវបានអនុញ្ញាតទេ។");
    case "VOIDS_NOT_SET_UP": return t("Voids are not set up on this database yet.", "មុខងារលុបមិនទាន់ត្រូវបានរៀបចំនៅលើមូលដ្ឋានទិន្នន័យនេះទេ។");
    default: break;
  }
  if (e && e.status === 429) return t("Too many actions too quickly. Wait a moment and try again.", "ធ្វើលឿនពេក។ សូមរង់ចាំបន្តិច រួចព្យាយាមម្ដងទៀត។");
  if (e && e.status === 401) return t("Your session ended. Please log in again.", "វគ្គចូលប្រើបានផុតកំណត់។ សូមចូលម្ដងទៀត។");
  if (e && e.status === 403) return t("Your role is not allowed to do this.", "តួនាទីរបស់អ្នកមិនអនុញ្ញាតទេ។");
  return (e && e.message) || t("Something went wrong.", "មានបញ្ហាអ្វីមួយ។");
}

// A refund confirmation whose answer we never saw: it may or may not have been recorded. Retrying is always safe, because
// the server answers a second confirmation of the same request with the first one's slip.
export const answerLost = (e) => !e || !e.status || e.status >= 500;

// Report: one number per line for the cards.
export function reportTotals(rep) {
  if (!rep) return null;
  return { gross: rep.grossCents, voided: rep.voidCents, net: rep.netCents, sales: rep.salesCount, voids: rep.voidCount };
}

// Prints the void slip only: the body is marked while the browser's print dialog is open (the slip's print CSS keys on it).
export const printSlip = () => {
  document.body.dataset.printing = "slip";
  const done = () => { delete document.body.dataset.printing; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
};
