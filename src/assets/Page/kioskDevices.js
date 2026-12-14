// Pure logic for Manager → Kiosks. The server decides what is allowed; this only shapes the screen.

export const STATUSES = {
  ACTIVE: { en: "Active", km: "សកម្ម", cls: "bg-[#00D9FF]/10 text-[#00D9FF] border-[#00D9FF]/30" },
  NEEDS_BRANCH: { en: "Needs branch", km: "ត្រូវកំណត់សាខា", cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30" },
  PENDING: { en: "Pending setup", km: "រង់ចាំដំឡើង", cls: "bg-gray-700/40 text-gray-300 border-gray-600/40" },
  REVOKED: { en: "Revoked", km: "បានដកសិទ្ធិ", cls: "bg-red-600/10 text-red-400 border-red-600/30" },
};

// branch: "" (all), "none", or a cinema id. All fields come from GET /api/manager/kiosks.
export function filterDevices(devices, { branch = "", status = "", search = "" } = {}) {
  const q = search.trim().toLowerCase();
  return devices.filter(
    (d) =>
      (!status || d.status === status) &&
      (!branch || (branch === "none" ? !d.cinema_id : String(d.cinema_id) === String(branch))) &&
      (!q || d.label.toLowerCase().includes(q))
  );
}

export const deviceBranch = (d) =>
  d.cinema_id ? { name: d.branch?.name || d.cinema, nameKm: d.branch?.nameKm || d.cinema } : null;

// The branch filter's choices: the cinemas that have a kiosk.
export function branchFilterOptions(devices) {
  const seen = new Map();
  for (const d of devices) if (d.cinema_id && !seen.has(d.cinema_id)) seen.set(d.cinema_id, { value: String(d.cinema_id), ...deviceBranch(d) });
  return [...seen.values()];
}

// Branches a kiosk can be given: those linked to a cinema, one per cinema.
export function cinemaChoices(branches) {
  const seen = new Map();
  for (const b of branches) if (b.cinemaId && !seen.has(b.cinemaId)) seen.set(b.cinemaId, b);
  return [...seen.values()];
}

export function actionsFor(d) {
  const live = d.status !== "REVOKED";
  return {
    assign: live,
    code: live && !!d.cinema_id && !d.locked,
    lock: live && !d.locked,
    unlock: live && !!d.locked,
    revoke: live,
  };
}

export const REASON_MAX = 200;
export const reasonOk = (reason) => {
  const n = reason.trim().length;
  return n > 0 && n <= REASON_MAX;
};

// value: from <input type="datetime-local">, so local time. -> ISO with a zone, or null if not in the future.
export function lockedUntilIso(value, now = Date.now()) {
  const ms = value ? new Date(value).getTime() : NaN;
  return ms > now ? new Date(ms).toISOString() : null;
}

const KHMER_ERRORS = {
  BAD_REQUEST: "ព័ត៌មានមិនត្រឹមត្រូវ។",
  BAD_CINEMA: "សូមជ្រើសរើសសាខា។",
  LABEL_TAKEN: "ឈ្មោះនេះត្រូវបានប្រើរួចហើយ។",
  NOT_FOUND: "រកមិនឃើញម៉ាស៊ីននេះទេ។",
  FORBIDDEN: "អ្នកមិនមានសិទ្ធិទេ។",
  DEVICE_REVOKED: "ម៉ាស៊ីននេះត្រូវបានដកសិទ្ធិហើយ។",
  DEVICE_NEEDS_BRANCH: "សូមកំណត់សាខាជាមុនសិន។",
  DEVICE_LOCKED: "សូមដោះសោម៉ាស៊ីននេះជាមុនសិន។",
  ALREADY_LOCKED: "ម៉ាស៊ីននេះជាប់សោរួចហើយ។",
  BAD_LOCK_TIME: "ពេលវេលាដោះសោត្រូវតែនៅពេលអនាគត។",
};

// The server writes English only. Khmer users get the translation for its code.
export function errorText(e, isKhmer) {
  if (!e?.status) return isKhmer ? "មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេបានទេ សូមព្យាយាមម្តងទៀត។" : "Could not reach the server. Please try again.";
  return (isKhmer && KHMER_ERRORS[e.code]) || e.message;
}
