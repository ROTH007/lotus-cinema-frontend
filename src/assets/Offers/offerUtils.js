// Helpers for the Offers page.

export const OFFER_TABS = [
  { key: "all", en: "All", km: "ទាំងអស់" },
  { key: "tickets", en: "Tickets", km: "សំបុត្រ" },
  { key: "snacks", en: "Snacks", km: "អាហារសម្រន់" },
  { key: "combos", en: "Combos", km: "ឈុត" },
];

// Today as "YYYY-MM-DD" from LOCAL date parts (not toISOString, which is UTC
// and would be a day behind in Cambodia, UTC+7, before 7am).
export function todayISO(now = new Date()) {
  return (
    now.getFullYear() +
    "-" +
    String(now.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(now.getDate()).padStart(2, "0")
  );
}

// An offer is shown only while start <= today <= end (both inclusive).
// ISO "YYYY-MM-DD" strings compare correctly as plain strings.
export function isActive(offer, today = todayISO()) {
  if (!offer) return false;
  if (offer.start && today < offer.start) return false;
  if (offer.end && today > offer.end) return false;
  return true;
}

export function activeOffers(offers, today = todayISO()) {
  return offers.filter((o) => isActive(o, today));
}

// "2027-12-31" -> "31 Dec 2027" (or Khmer month), with no timezone shift
export function formatDate(iso, isKhmer = false) {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  if (!y || !m || !d) return iso || "";
  return new Date(y, m - 1, d).toLocaleDateString(isKhmer ? "km-KH" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
