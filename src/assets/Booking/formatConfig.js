// How each screen format LOOKS on the booking page.
// Formats only change the look (screen shape, seat size, badge). Seat counts
// always come from the hall in the database — a format never adds seats.
export const FORMATS = {
  "2D": { key: "2D", label: "2D", badge: null, screen: "standard", seat: "md" },
  "3D": { key: "3D", label: "3D", badge: "3D", screen: "standard", seat: "md" },
  IMAX: { key: "IMAX", label: "IMAX", badge: "IMAX", screen: "imax", seat: "lg" },
  SCREENX: { key: "SCREENX", label: "Screen X", badge: "SCREEN X", screen: "screenx", seat: "md" },
  "4DX": { key: "4DX", label: "4DX", badge: "4DX", screen: "standard", seat: "md" },
  VIP: { key: "VIP", label: "VIP", badge: "VIP", screen: "standard", seat: "md" },
};

export function formatOf(screenType) {
  const k = String(screenType || "2D").toUpperCase().replace(/[\s_-]/g, "");
  return FORMATS[k] || { ...FORMATS["2D"], key: k, label: screenType, badge: screenType };
}

// Seat box sizes. IMAX gets bigger seats (same count).
export const SEAT_SIZES = {
  md: { box: "w-5 h-5 sm:w-7 sm:h-7", gap: "gap-1 sm:gap-2", rowGap: "space-y-1 sm:space-y-2" },
  lg: { box: "w-6 h-6 sm:w-9 sm:h-9", gap: "gap-1.5 sm:gap-2.5", rowGap: "space-y-1.5 sm:space-y-2.5" },
};

// "2026-12-03" -> { day: 3, mon: "Dec" } without timezone shifts
export function dateParts(iso, locale = "en-US") {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  if (!y || !m || !d) return { day: "–", mon: "" };
  const dt = new Date(y, m - 1, d);
  return { day: d, mon: dt.toLocaleDateString(locale, { month: "short" }) };
}

// "18:30" -> { time: "6:30", ampm: "pm" }
export function timeParts(hhmm) {
  const [h, m] = String(hhmm || "").split(":").map(Number);
  if (Number.isNaN(h)) return { time: hhmm || "", ampm: "" };
  const ampm = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { time: `${h12}:${String(m || 0).padStart(2, "0")}`, ampm };
}

export function ordinal(n) {
  const v = n % 100;
  if (v >= 11 && v <= 13) return "th";
  return { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th";
}
