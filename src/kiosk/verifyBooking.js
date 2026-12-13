// Prototype verification. Pure functions, no network, no database.
// Rule: arbitrary QR text is NEVER valid. Only text that matches the token of
// a booking in mockBookings.js can pass, and even then payment and ticket
// status are checked.
import { KIOSK_MOCK_ENABLED, MOCK_BOOKINGS, QR_PREFIX } from "./mockBookings";

export const RESULT = {
  VALID: "VALID",
  INVALID_QR: "INVALID_QR", // not a Lotus kiosk QR at all
  NOT_FOUND: "NOT_FOUND", // looks like ours, but no such booking
  UNPAID: "UNPAID",
  EXPIRED: "EXPIRED",
  TOO_EARLY: "TOO_EARLY", // more than 2 hours before the show starts
  NOT_TODAY: "NOT_TODAY", // the show date is not today (Asia/Phnom_Penh)
  ALREADY_PRINTED: "ALREADY_PRINTED",
};

const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

// ---- show-day and early-scan rule (pure: "now" is always passed in) ----
const TIME_ZONE = "Asia/Phnom_Penh";
const FALLBACK_RUNTIME_MIN = 240; // used when runtimeMinutes is missing or unparseable (fallbackUsed = true)
const EARLY_MIN = 120; // scanning opens 2 hours before the show starts
const GRACE_MIN = 30; // the ticket stays valid until the show end + 30 minutes
const MIN_MS = 60_000;
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

// Calendar date in Phnom Penh as "yyyy-mm-dd", whatever the machine's own time zone is.
export const phnomPenhDate = (date) => dayFormat.format(date);

// "dd/mm/yyyy" show date for the NOT_TODAY message.
export const formatShowDate = (booking) => {
  const [y, m, d] = phnomPenhDate(new Date(booking.startsAt)).split("-");
  return `${d}/${m}/${y}`;
};

// Replaces {DATE} in a NOT_TODAY message (English or Khmer) with the show date.
export const fillShowDate = (text, booking) => text.replaceAll("{DATE}", formatShowDate(booking));

export function showWindow(booking) {
  const start = new Date(booking.startsAt);
  const runtime = Number(booking.runtimeMinutes);
  const fallbackUsed = !(Number.isFinite(runtime) && runtime > 0);
  const minutes = fallbackUsed ? FALLBACK_RUNTIME_MIN : runtime;
  // Scanning opens at the LATER of 2 hours before the start and 00:00 of the show date (Phnom Penh).
  const midnight = Number.isNaN(start.getTime()) ? start : new Date(`${phnomPenhDate(start)}T00:00:00+07:00`); // an invalid start stays invalid
  const opens = new Date(Math.max(start.getTime() - EARLY_MIN * MIN_MS, midnight.getTime()));
  return { start, opens, end: new Date(start.getTime() + (minutes + GRACE_MIN) * MIN_MS), fallbackUsed };
}

// Returns EXPIRED, NOT_TODAY, TOO_EARLY (in that order) or null when the time window allows a print.
export function evaluateTimeRules(booking, now) {
  const { start, opens, end } = showWindow(booking);
  if (Number.isNaN(start.getTime())) return RESULT.NOT_FOUND; // no usable showtime: never print
  if (now > end) return RESULT.EXPIRED;
  if (phnomPenhDate(start) !== phnomPenhDate(now)) return RESULT.NOT_TODAY;
  if (now < opens) return RESULT.TOO_EARLY;
  return null;
}

// Order: UNPAID -> EXPIRED -> ALREADY_PRINTED -> NOT_TODAY -> TOO_EARLY -> VALID (a printed ticket says "printed" whatever the day or hour).
export function judge(booking, now) {
  if (booking.paymentStatus !== "PAID") return { code: RESULT.UNPAID, booking };
  const timeCode = booking.ticketStatus === "EXPIRED" ? RESULT.EXPIRED : evaluateTimeRules(booking, now);
  if (timeCode === RESULT.NOT_FOUND) return { code: timeCode, booking: null };
  if (timeCode === RESULT.EXPIRED) return { code: timeCode, booking };
  if (booking.ticketStatus === "PRINTED") return { code: RESULT.ALREADY_PRINTED, booking };
  if (timeCode) return { code: timeCode, booking }; // NOT_TODAY or TOO_EARLY
  if (booking.ticketStatus === "READY") return { code: RESULT.VALID, booking };
  return { code: RESULT.NOT_FOUND, booking: null }; // unknown status: never print
}

export function verifyQrText(text, now = new Date()) {
  const value = typeof text === "string" ? text.trim() : "";
  // Phase 2 token shape (43-char base64url), or the prototype prefix when mock data is enabled.
  const shapeOk = TOKEN_SHAPE.test(value) || (KIOSK_MOCK_ENABLED && QR_PREFIX !== "" && value.startsWith(QR_PREFIX));
  if (!shapeOk) return { code: RESULT.INVALID_QR, booking: null };
  const booking = MOCK_BOOKINGS.find((b) => b.token === value);
  return booking ? judge(booking, now) : { code: RESULT.NOT_FOUND, booking: null };
}

