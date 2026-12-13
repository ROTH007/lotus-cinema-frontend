// PROTOTYPE DATA ONLY. These are not real bookings and nothing here is read
// from, or written to, the booking database. The kiosk prototype checks scans
// against this list (see verifyBooking.js).
//
// DEVELOPMENT ONLY: the records, tokens and the QR prefix exist only when
// KIOSK_MOCK_ENABLED is true (dev server, or a build made with VITE_KIOSK_ENABLED="true",
// e.g. a Vercel Preview). In any other build they are removed from the bundle, the list is empty, and no QR code or reference can ever be accepted.
//
//   paymentStatus: "PAID" | "UNPAID"
//   ticketStatus:  "READY" | "PRINTED" | "EXPIRED"

// A QR code is only accepted if it starts with this prefix AND the whole text
// matches the `token` of one of the bookings below.
export const KIOSK_MOCK_ENABLED = import.meta.env.DEV || import.meta.env.VITE_KIOSK_ENABLED === "true";
export const QR_PREFIX = KIOSK_MOCK_ENABLED ? "LOTUS-KIOSK:" : "";

// Show times are relative to "now" so every test case stays valid whenever the page is opened.
// Phnom Penh is a fixed UTC+7 (no daylight saving), so shifting by 7 h gives its wall clock.
//   startsAt: ISO string with +07:00, runtimeMinutes: film length (the kiosk adds 30 min after the end)
const at = (minutesFromNow) => new Date(Date.now() + minutesFromNow * 60_000 + 7 * 3_600_000).toISOString().slice(0, 19) + "+07:00";
const show = (startsAt) => ({ startsAt, date: startsAt.slice(0, 10), showtime: startsAt.slice(11, 16) });

export const MOCK_BOOKINGS = KIOSK_MOCK_ENABLED
  ? [
  {
    scenario: { en: "Valid booking", km: "ការកក់ត្រឹមត្រូវ" },
    reference: "LCK-7F3A91",
    token: `${QR_PREFIX}7F3A91-VALID`,
    movieTitle: "LIVIATAN RISING",
    movieTitleKm: "លីវីយាតាន កើនឡើង",
    poster: "https://i.pinimg.com/1200x/0f/6e/f5/0f6ef55b30c8bae3ac82e58a5fa95800.jpg",
    cinema: "Lotus Cinema · Aeon Mall",
    hall: "Hall 2 · IMAX",
    ...show(at(60)), // today, 1 hour away
    runtimeMinutes: 150,
    seats: ["D5", "D6"],
    quantity: 2,
    paymentStatus: "PAID",
    ticketStatus: "READY",
  },
  {
    scenario: { en: "Unpaid booking", km: "ការកក់មិនទាន់បង់ប្រាក់" },
    reference: "LCK-2B8C44",
    token: `${QR_PREFIX}2B8C44-UNPAID`,
    movieTitle: "TRON",
    movieTitleKm: "ត្រុន",
    poster: "https://i.pinimg.com/1200x/08/c1/d3/08c1d3100061b1f6302ead6106d4910f.jpg",
    cinema: "Lotus Cinema · Chip Mong",
    hall: "Hall 1",
    ...show(at(60)),
    runtimeMinutes: 120,
    seats: ["C3"],
    quantity: 1,
    paymentStatus: "UNPAID",
    ticketStatus: "READY",
  },
  {
    scenario: { en: "Expired booking", km: "ការកក់ផុតកំណត់" },
    reference: "LCK-9D1E07",
    token: `${QR_PREFIX}9D1E07-EXPIRED`,
    movieTitle: "DUNE",
    movieTitleKm: "ឌូន",
    poster: "https://i.pinimg.com/736x/9a/6a/dd/9a6add70b773e23723f1bb4536417b7c.jpg",
    cinema: "Lotus Cinema · Aeon Mall",
    hall: "Hall 3 · 3D",
    ...show("2026-12-01T21:15:00+07:00"),
    runtimeMinutes: 140,
    seats: ["F8", "F9", "F10"],
    quantity: 3,
    paymentStatus: "PAID",
    ticketStatus: "EXPIRED",
  },
  {
    scenario: { en: "Already printed", km: "បានបោះពុម្ពរួចហើយ" },
    reference: "LCK-5A6F12",
    token: `${QR_PREFIX}5A6F12-PRINTED`,
    movieTitle: "LOKI",
    movieTitleKm: "",
    poster: "https://i.pinimg.com/736x/8c/b3/6f/8cb36f4cd2295e0009dcdb5c6c75905f.jpg",
    cinema: "Lotus Cinema · Siem Reap",
    hall: "Hall 1",
    ...show(at(60)),
    runtimeMinutes: 110,
    seats: ["B1", "B2"],
    quantity: 2,
    paymentStatus: "PAID",
    ticketStatus: "PRINTED",
  },
  {
    scenario: { en: "Too early (5 h away)", km: "ឆាប់ពេក (នៅសល់ ៥ ម៉ោង)" },
    reference: "LCK-3C5D21",
    token: `${QR_PREFIX}3C5D21-EARLY`,
    movieTitle: "DUNE",
    movieTitleKm: "ឌូន",
    poster: "https://i.pinimg.com/736x/9a/6a/dd/9a6add70b773e23723f1bb4536417b7c.jpg",
    cinema: "Lotus Cinema · Aeon Mall",
    hall: "Hall 3 · 3D",
    ...show(at(300)), // today, 5 hours away
    runtimeMinutes: 130,
    seats: ["A1", "A2"],
    quantity: 2,
    paymentStatus: "PAID",
    ticketStatus: "READY",
  },
  {
    scenario: { en: "Show tomorrow 00:30", km: "ការបញ្ចាំងថ្ងៃស្អែក 00:30" },
    reference: "LCK-8E4B60",
    token: `${QR_PREFIX}8E4B60-TOMORROW`,
    movieTitle: "TRON",
    movieTitleKm: "ត្រុន",
    poster: "https://i.pinimg.com/1200x/08/c1/d3/08c1d3100061b1f6302ead6106d4910f.jpg",
    cinema: "Lotus Cinema · Chip Mong",
    hall: "Hall 1",
    // Tomorrow's date at 00:30. NOT_TODAY shows from 22:30 tonight (the 2-hour window is open but the
    // date differs); before that the rule gives TOO_EARLY, which comes first.
    ...show(`${at(24 * 60).slice(0, 10)}T00:30:00+07:00`),
    runtimeMinutes: 120,
    seats: ["C3"],
    quantity: 1,
    paymentStatus: "PAID",
    ticketStatus: "READY",
  },
  ]
  : [];
