// Pieces of the branch closure screens shared by Manager → Locations and Approvals.

// Branch status wording and colours, shared by Manager → Locations and the Superadmin dashboard.
export const STATUS_BADGE = {
  ACTIVE: { cls: "bg-green-500/15 text-green-400", en: "Open", km: "បើក" },
  TEMPORARILY_CLOSED: { cls: "bg-amber-500/15 text-amber-400", en: "Temporarily closed", km: "បិទបណ្ដោះអាសន្ន" },
  INACTIVE: { cls: "bg-gray-700/50 text-gray-400", en: "Inactive", km: "មិនសកម្ម" },
};

export const ACTION_LABEL = {
  CLOSE_TEMP: { en: "Temporary closure", km: "បិទបណ្ដោះអាសន្ន" },
  REOPEN: { en: "Reopening", km: "បើកឡើងវិញ" },
};

// The server's own message (503 included: the tables are migrated on TEST, so show what the server says), plus a hint for
// the cases a user can act on. 403 is normal: the role is read from the database.
export function closureError(e, t) {
  const hint =
    e.code === "BRANCH_STATE" ? t("The branch already changed. The list was refreshed.", "សាខាបានប្តូររួចហើយ។ បានធ្វើបច្ចុប្បន្នភាពបញ្ជី។")
    : e.code === "REQUEST_PENDING" ? t("This branch already has an open request.", "សាខានេះមានសំណើដែលកំពុងរង់ចាំរួចហើយ។")
    : e.code === "ALREADY_DECIDED" ? t("Someone decided it first. The list was refreshed.", "មានអ្នកផ្សេងសម្រេចរួចហើយ។ បានធ្វើបច្ចុប្បន្នភាពបញ្ជី។")
    : e.status === 403 ? t("Your role is not allowed to do this.", "តួនាទីរបស់អ្នកមិនអនុញ្ញាតទេ។")
    : "";
  return hint ? `${e.message} — ${hint}` : e.message;
}

// Waiting requests (PENDING) and the history (APPROVED / REJECTED, newest decision first).
// The server sends every request to a SUPERADMIN, newest first, so this only splits and orders them.
export function splitRequests(requests) {
  const all = requests || [];
  const when = (r) => Date.parse(r.decidedAt) || 0;
  return {
    pending: all.filter((r) => r.status === "PENDING"),
    history: all
      .filter((r) => r.status === "APPROVED" || r.status === "REJECTED")
      .sort((a, b) => when(b) - when(a) || b.id - a.id),
  };
}

// "2026-12-18 14:05" in the viewer's time zone; an unreadable value is shown as it came.
export function formatWhen(v) {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// The banner on the booking page, chosen by the branch status alone. The Khmer text is copied from
// CLOSED_BODY in the backend's utils/showtimeBranch.js so the page and the API say the same thing.
// ACTIVE, or no status at all (a server without branches.status), has no banner.
export function branchClosedMessage(status) {
  if (status === "TEMPORARILY_CLOSED")
    return {
      en: "This branch is temporarily closed. New bookings and new showtimes cannot be made here for now. Existing showtimes stay listed, and customers with a valid ticket can still attend under the usual conditions.",
      km: "សាខានេះបានបិទបណ្ដោះអាសន្ន។ បច្ចុប្បន្ន មិនអាចធ្វើការកក់ថ្មី ឬបង្កើតការបញ្ចាំងថ្មីនៅសាខានេះបានទេ។ ការបញ្ចាំងដែលមានស្រាប់នៅតែបង្ហាញក្នុងបញ្ជី ហើយអតិថិជនដែលមានសំបុត្រត្រឹមត្រូវនៅតែអាចចូលទស្សនាបានតាមលក្ខខណ្ឌធម្មតា។",
    };
  if (status === "INACTIVE")
    return { en: "This branch is not open for booking.", km: "សាខានេះមិនបើកសម្រាប់កក់ទេ" };
  return null;
}

// Counts for the dashboard tiles and one row per branch, from the two lists the page already fetches.
// A branch can be both temporarily closed and switched off, so those tiles can overlap.
export function branchSummary(branches, requests) {
  const waiting = new Map((requests || []).filter((r) => r.status === "PENDING").map((r) => [r.branchId, r]));
  const rows = (branches || []).map((b) => ({
    id: b.id,
    name: b.name,
    status: b.status || "ACTIVE", // a server without branches.status sends none
    switchedOff: b.isActive === false,
    waiting: waiting.get(b.id) || null,
  }));
  return {
    rows,
    open: rows.filter((r) => r.status === "ACTIVE" && !r.switchedOff).length,
    temporarilyClosed: rows.filter((r) => r.status === "TEMPORARILY_CLOSED").length,
    switchedOff: rows.filter((r) => r.switchedOff || r.status === "INACTIVE").length,
    waiting: waiting.size,
  };
}

// The assignment screen: a MANAGER may have no cinema (head manager); a POS_STAFF (the till) must have one.
// `value` is what the cinema picker holds: "" or "all" for none, otherwise a cinema id as text.
export const takesCinema = (role) => role === "MANAGER" || role === "POS_STAFF";
export const cinemaIdFor = (role, value) => (!takesCinema(role) || value == null || value === "" || value === "all" ? null : Number(value));
export const assignmentReady = (role, value) => role !== "POS_STAFF" || (value != null && value !== "" && value !== "all");

// Tabs a branch manager (a MANAGER limited to one cinema) does not get. Cosmetic: the server refuses these anyway.
const HEAD_ONLY_TABS = new Set(["banner", "popup", "offers", "customers"]);
export function visibleTabs(tabs, cinemaId) {
  return cinemaId == null ? tabs : tabs.filter((x) => !HEAD_ONLY_TABS.has(x.key));
}

// The signed-in manager's branch names for the header. `branches` is what GET /branches/all returns to them,
// which for a branch manager is only their own cinema's.
export function branchLabel(cinemaId, branches) {
  if (cinemaId == null) return "";
  return (branches || []).filter((b) => b.cinemaId === cinemaId).map((b) => b.name).join(" · ");
}

// One entry per cinema, named after its branch(es), for the assignment screen.
export function cinemaOptions(branches) {
  const byCinema = new Map();
  for (const b of branches || []) {
    if (b.cinemaId == null) continue;
    byCinema.set(b.cinemaId, [...(byCinema.get(b.cinemaId) || []), b.name]);
  }
  return [...byCinema].map(([id, names]) => ({ id, label: names.join(" · ") })).sort((a, b) => a.id - b.id);
}
