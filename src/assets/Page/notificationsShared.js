// The notification bell, the pure parts: wording (English and Khmer), where an item leads, and the read state kept in the browser.
// Read state is per signed-in user AND per event key (the server gives each event a stable key, e.g. "void-pending:12"); it is only
// a memory of "I have looked at this". It never hides something that still needs action: those stay in the list until resolved.
import { ATTENTION, eventName } from "./systemStatusShared.js";

export const POLL_MS = 60_000; // one request a minute at most
export const IDLE_MS = 10 * 60_000; // no clicks, keys or scrolling for this long: stop asking until the person is back
export const READ_KEEP_MS = 14 * 86400e3; // a stored "read" is forgotten after two weeks (the server shows a week)
export const READ_MAX = 300;

// ---- when to ask the server
export const shouldPoll = ({ visible, online = true, lastActiveAt, now = Date.now() }) => !!visible && !!online && now - lastActiveAt < IDLE_MS;
// after failures wait longer (1, 2, 4, 5 minutes), never hammer a server that is down or asleep
export const nextDelay = (failures) => Math.min(POLL_MS * 2 ** Math.max(0, failures), 5 * 60_000);

// ---- where an item leads: the section the server names, as this role's own screen calls it
const TARGET = {
  SUPERADMIN: { POS_VOIDS: "pos", CLOSURES: "approvals", SYSTEM_STATUS: "status", ACCESS: "access", HR_STAFF: "hr" },
  MANAGER: { POS_VOIDS: "pos", MY_CLOSURES: "locations", HR_STAFF: "staff" },
  POS_STAFF: { POS_VOIDS: "voids" },
  HR: { HR_STAFF: "employees" }, // the HR page has one section; its own tabs hold the rest
};
export const targetFor = (role, item) => (TARGET[role] && TARGET[role][item.section]) || null;

// ---- wording
const closureWhat = (a, t) => (a === "REOPEN" ? t("reopening", "ការបើកឡើងវិញ") : t("temporary closure", "ការបិទបណ្ដោះអាសន្ន"));
const receipt = (p) => (p.receiptNo ? ` ${p.receiptNo}` : "");
const SYSTEM = {
  DB_DOWN: (p, t) => [t("The database is not answering", "មូលដ្ឋានទិន្នន័យមិនឆ្លើយតប"), t("Customers cannot book. Open System Status.", "អតិថិជនមិនអាចកក់បានទេ។ សូមបើកស្ថានភាពប្រព័ន្ធ។")],
  HEALTH_DEGRADED: (p, t) => [t("The system reports a problem", "ប្រព័ន្ធរាយការណ៍ពីបញ្ហា"), t("Open System Status for the details.", "សូមបើកស្ថានភាពប្រព័ន្ធដើម្បីមើលព័ត៌មានលម្អិត។")],
  SECURITY_ATTENTION: (p, t) => [t("Security activity worth a look", "សកម្មភាពសុវត្ថិភាពដែលគួរពិនិត្យ"), `${ATTENTION[p.event] ? t(ATTENTION[p.event][0], ATTENTION[p.event][1]) : eventName(p.event, t)} (${p.lastHour})`],
  KIOSK_OFFLINE: (p, t) => [t(`${p.count} kiosk(s) offline`, `ម៉ាស៊ីនសេវាខ្លួនឯង ${p.count} ដាច់ទំនាក់ទំនង`), (p.labels || []).join(", ")],
  KIOSK_UNKNOWN: (p, t) => [t(`${p.count} kiosk(s) need an agent update`, `ម៉ាស៊ីនសេវាខ្លួនឯង ${p.count} ត្រូវធ្វើបច្ចុប្បន្នភាពកម្មវិធី`), (p.labels || []).join(", ")],
  RESTARTED: (p, t) => [t("The server restarted", "ម៉ាស៊ីនមេបានចាប់ផ្ដើមឡើងវិញ"), t(`About ${p.minutes} min ago. Request figures start again from zero.`, `ប្រហែល ${p.minutes} នាទីមុន។ ចំនួនសំណើចាប់ផ្ដើមពីសូន្យឡើងវិញ។`)],
};
const ACCOUNT_STATUS = { SUSPENDED: ["suspended", "ផ្អាក"], DEACTIVATED: ["deactivated", "បិទ"], LOCKED: ["locked", "ចាក់សោ"] };
const accountStatus = (s) => ACCOUNT_STATUS[s] || [String(s || "").toLowerCase(), String(s || "").toLowerCase()];
const OUTCOME = {
  REJECTED: { en: "was rejected", km: "ត្រូវបានបដិសេធ" },
  REVOKED: { en: "approval was withdrawn", km: "ការយល់ព្រមត្រូវបានដកវិញ" },
  EXPIRED: { en: "approval ran out", km: "ការយល់ព្រមបានផុតកំណត់" },
  WITHDRAWN: { en: "was closed by a manager", km: "ត្រូវបានអ្នកគ្រប់គ្រងបិទ" },
};

// -> { title, detail } for one item; unknown types are shown plainly rather than dropped
export function describe(item, t) {
  const p = item.params || {};
  switch (item.type) {
    case "VOID_REQUEST_PENDING": return { title: t("A void is waiting for your decision", "សំណើលុបកំពុងរង់ចាំការសម្រេចរបស់អ្នក"), detail: t(`Receipt${receipt(p)}`, `បង្កាន់ដៃ${receipt(p)}`) };
    case "VOID_REFUND_READY": return { title: t("Refund approved: hand back the cash", "បានយល់ព្រម៖ សូមសងប្រាក់វិញ"), detail: `${t(`Receipt${receipt(p)}`, `បង្កាន់ដៃ${receipt(p)}`)}${p.reassigned ? ` · ${t("handed to you by a manager", "ប្រគល់ឱ្យអ្នកដោយអ្នកគ្រប់គ្រង")}` : ""}` };
    case "VOID_REASSIGNED_AWAY": return { title: t("Your approved refund was handed to another cashier", "ការសងប្រាក់ដែលបានយល់ព្រមត្រូវបានប្រគល់ឱ្យអ្នកលក់ម្នាក់ទៀត"), detail: t(`Receipt${receipt(p)}. Nothing for you to do.`, `បង្កាន់ដៃ${receipt(p)}។ អ្នកមិនចាំបាច់ធ្វើអ្វីទេ។`) };
    case "VOID_DECIDED": { const o = OUTCOME[p.outcome] || { en: "changed", km: "បានផ្លាស់ប្ដូរ" }; return { title: t(`Your void request ${o.en}`, `សំណើលុបរបស់អ្នក ${o.km}`), detail: t(`Receipt${receipt(p)}`, `បង្កាន់ដៃ${receipt(p)}`) }; }
    case "HR_ACCOUNT_STILL_ACTIVE": return { title: t(`Employee ${p.employeeNo} has left but the account is still active`, `និយោជិត ${p.employeeNo} បានចាកចេញ ប៉ុន្តែគណនីនៅតែសកម្ម`), detail: t("A Superadmin deactivates the account in Manager Access.", "សុបើរអេដមីនបិទគណនីក្នុង សិទ្ធិអ្នកគ្រប់គ្រង។") };
    case "HR_ACCOUNT_NOT_ACTIVE": return { title: t(`Employee ${p.employeeNo} works here but the account is not active`, `និយោជិត ${p.employeeNo} កំពុងធ្វើការ ប៉ុន្តែគណនីមិនសកម្ម`), detail: t(`Account status: ${accountStatus(p.accountStatus)[0]}. Check it in the HR list.`, `ស្ថានភាពគណនី៖ ${accountStatus(p.accountStatus)[1]}។ សូមពិនិត្យក្នុងបញ្ជី HR។`) };
    case "HR_ACCOUNT_BRANCH_DIFFERS": return { title: t(`Employee ${p.employeeNo}: the account's branch is not the work branch`, `និយោជិត ${p.employeeNo}៖ សាខាគណនីមិនដូចសាខាធ្វើការ`), detail: t(`Works at ${p.branch || "head office"}; the account is for ${p.accountBranch || "another branch"}.`, `ធ្វើការនៅ ${p.branchKm || p.branch || "ការិយាល័យកណ្ដាល"}។ គណនីសម្រាប់សាខាផ្សេង។`) };
    case "HR_ATTENDANCE_INCOMPLETE": return { title: t(`Attendance of employee ${p.employeeNo} was never closed`, `វត្តមានរបស់និយោជិត ${p.employeeNo} មិនត្រូវបានបិទ`), detail: t(`${p.branch || ""} · shift of ${p.shiftDate}. Correct it in the attendance board.`, `${p.branchKm || p.branch || ""} · វេនថ្ងៃ ${p.shiftDate}។ សូមកែក្នុងតារាងវត្តមាន។`) };
    case "HR_HIRED": return { title: t(`New employee ${p.employeeNo}`, `និយោជិតថ្មី ${p.employeeNo}`), detail: p.branchKm || p.branch ? t(p.branch || "Head office", p.branchKm || p.branch) : t("Head office", "ការិយាល័យកណ្ដាល") };
    case "HR_ENDED": return { title: t(`Employment of ${p.employeeNo} ended`, `ការងាររបស់ ${p.employeeNo} បានបញ្ចប់`), detail: p.branch ? t(p.branch, p.branchKm || p.branch) : t("Head office", "ការិយាល័យកណ្ដាល") };
    case "HR_TRANSFERRED": return { title: t(`Employee ${p.employeeNo} was transferred`, `និយោជិត ${p.employeeNo} ត្រូវបានផ្លាស់ប្ដូរសាខា`), detail: t(`${p.fromBranch || "Head office"} → ${p.toBranch || "Head office"}`, `${p.fromBranchKm || p.fromBranch || "ការិយាល័យកណ្ដាល"} → ${p.toBranchKm || p.toBranch || "ការិយាល័យកណ្ដាល"}`) };
    case "HR_LEAVE_STARTED": return { title: t(`Employee ${p.employeeNo} is on leave`, `និយោជិត ${p.employeeNo} ឈប់សម្រាក`), detail: p.branch ? t(p.branch, p.branchKm || p.branch) : "" };
    case "HR_LEAVE_ENDED": return { title: t(`Employee ${p.employeeNo} is back from leave`, `និយោជិត ${p.employeeNo} ត្រឡប់ពីការឈប់សម្រាក`), detail: p.branch ? t(p.branch, p.branchKm || p.branch) : "" };
    case "CLOSURE_REQUEST_PENDING": return { title: t("A branch request is waiting for your decision", "សំណើរបស់សាខាកំពុងរង់ចាំការសម្រេចរបស់អ្នក"), detail: `${p.branch} · ${closureWhat(p.action, t)}` };
    case "CLOSURE_DECIDED": return { title: p.outcome === "APPROVED" ? t("Your branch request was approved", "សំណើសាខារបស់អ្នកត្រូវបានអនុម័ត") : t("Your branch request was rejected", "សំណើសាខារបស់អ្នកត្រូវបានបដិសេធ"), detail: `${p.branch} · ${closureWhat(p.action, t)}` };
    default: {
      const code = String(item.type || "").replace(/^SYSTEM_/, "");
      if (String(item.type).startsWith("SYSTEM_") && SYSTEM[code]) { const [title, detail] = SYSTEM[code](p, t); return { title, detail }; }
      return { title: t("Notification", "ការជូនដំណឹង"), detail: "" };
    }
  }
}

export const TONE = { critical: "border-red-500/40 bg-red-600/10", warn: "border-yellow-500/30 bg-yellow-500/5", info: "border-white/10 bg-white/[0.03]" };

// ---- read state (browser only): one record per signed-in user, one entry per event key
const storeKey = (userId) => `lotus.notif.read.v1.${userId}`;
export function loadRead(userId, storage) {
  if (!Number.isInteger(userId) || userId <= 0) return {};
  try {
    const v = JSON.parse(storage.getItem(storeKey(userId)) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
// forget old entries (a key that is no longer listed and older than two weeks) and cap the size
export function prune(read, items, now = Date.now()) {
  const live = new Set(items.map((i) => i.key));
  const kept = Object.entries(read).filter(([k, at]) => Number.isFinite(at) && (live.has(k) || now - at < READ_KEEP_MS));
  return Object.fromEntries(kept.sort((a, b) => b[1] - a[1]).slice(0, READ_MAX));
}
export function markRead(userId, keys, read, storage, now = Date.now()) {
  if (!Number.isInteger(userId) || userId <= 0) return read;
  const next = { ...read };
  for (const k of keys) if (!next[k]) next[k] = now;
  try { storage.setItem(storeKey(userId), JSON.stringify(next)); } catch { /* private mode or full: the badge just comes back */ }
  return next;
}
// the number on the bell: events not looked at yet. Needing action is shown separately and never hidden by "read".
export const summary = (items, read) => ({
  unread: items.filter((i) => !read[i.key]).length,
  needAction: items.filter((i) => i.kind === "action").length,
});
