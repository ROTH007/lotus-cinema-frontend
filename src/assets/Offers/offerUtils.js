// Helpers for the Offers page. Which offers are shown (switched on, inside their
// dates, Cambodia time) is decided by the server: GET /api/offers.

export const OFFER_TABS = [
  { key: "all", en: "All", km: "ទាំងអស់" },
  { key: "tickets", en: "Tickets", km: "សំបុត្រ" },
  { key: "snacks", en: "Snacks", km: "អាហារសម្រន់" },
  { key: "combos", en: "Combos", km: "ឈុត" },
];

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
