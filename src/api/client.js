// Central API client for Lotus Cinema.
// In dev, Vite proxies /api -> http://localhost:4000 (see vite.config.js).
// In production (frontend on Vercel, backend on Render), VITE_API_URL
// points at the deployed backend, e.g. https://lotus-cinema-backend.onrender.com

const API_BASE = import.meta.env.VITE_API_URL || "";

const TOKEN_KEY = "lotus_token";
const USER_KEY = "lotus_user";
const MUST_CHANGE_KEY = "lotus_must_change"; // 1 while the session may only replace a temporary password
const FLASH_KEY = "lotus_flash"; // why the person was signed out, shown once on the sign-in page

// Server answers that mean "this session is over" (revoked, suspended, deactivated, temporary password expired).
const SESSION_ENDED = new Set(["SESSION_REVOKED", "ACCOUNT_SUSPENDED", "ACCOUNT_DEACTIVATED", "ACCOUNT_INACTIVE", "PASSWORD_EXPIRED"]);

export const Auth = {
  get token() {
    return localStorage.getItem(TOKEN_KEY);
  },
  get user() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  },
  get mustChange() {
    return localStorage.getItem(MUST_CHANGE_KEY) === "1";
  },
  setMustChange(on) {
    if (on === this.mustChange) return; // nothing changed: do not wake every listener (it made a request loop)
    if (on) localStorage.setItem(MUST_CHANGE_KEY, "1");
    else localStorage.removeItem(MUST_CHANGE_KEY);
    window.dispatchEvent(new Event("auth-change"));
  },
  save(token, user, { mustChange = false } = {}) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (mustChange) localStorage.setItem(MUST_CHANGE_KEY, "1");
    else localStorage.removeItem(MUST_CHANGE_KEY);
    window.dispatchEvent(new Event("auth-change"));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(MUST_CHANGE_KEY);
    window.dispatchEvent(new Event("auth-change"));
  },
  // The reason a session ended, kept for the sign-in page (read once).
  flash(code, message) {
    try { sessionStorage.setItem(FLASH_KEY, JSON.stringify({ code, message })); } catch { /* private mode: the message is lost, nothing else */ }
  },
  takeFlash() {
    try {
      const raw = sessionStorage.getItem(FLASH_KEY);
      sessionStorage.removeItem(FLASH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (Auth.token) headers.Authorization = `Bearer ${Auth.token}`;

  const res = await fetch(`${API_BASE}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok && headers.Authorization) {
    // A signed-in person whose session the server ended (revoked, suspended, deactivated, expired): sign out and say why.
    // The sign-in calls themselves never do this: a wrong password is just a wrong password.
    const signingIn = path.startsWith("/auth/login") || path.startsWith("/auth/google") || path.startsWith("/auth/change-password");
    if (!signingIn && (SESSION_ENDED.has(data.code) || (res.status === 401 && !data.code))) {
      Auth.flash(data.code || "SESSION_EXPIRED", data.error);
      Auth.clear();
    } else if (data.code === "PASSWORD_CHANGE_REQUIRED") {
      Auth.setMustChange(true); // the app then shows the change-password screen
    }
  }
  if (!res.ok) {
    const err = new Error(data.error || "Something went wrong");
    err.status = res.status; // e.g. 429 from the coupon check
    err.code = data.code; // only some routes send one
    err.data = data; // the rest of the answer (counts, per-row errors) for the screens that need it
    throw err;
  }
  return data;
}

// convenience helpers
export const MoviesAPI = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api(`/movies${qs ? "?" + qs : ""}`);
  },
  get: (id) => api(`/movies/${id}`),
  genres: () => api(`/movies/genres`),
  addReview: (id, stars, comment) =>
    api(`/movies/${id}/reviews`, { method: "POST", body: { stars, comment } }),
  // manager
  create: (m) => api(`/movies`, { method: "POST", body: m }),
  update: (id, m) => api(`/movies/${id}`, { method: "PUT", body: m }),
  archive: (id) => api(`/movies/${id}`, { method: "DELETE" }),
};

export const ShowtimesAPI = {
  seats: (id) => api(`/showtimes/${id}/seats`),
  halls: () => api(`/showtimes/meta/halls`),
  byDate: (date) => api(`/showtimes/by-date/${date}`),
  calendar: (from, to) => api(`/showtimes/calendar/${from}/${to}`),
  create: (s) => api(`/showtimes`, { method: "POST", body: s }),
  // manager
  list: () => api(`/showtimes`),
  update: (id, s) => api(`/showtimes/${id}`, { method: "PUT", body: s }),
  remove: (id) => api(`/showtimes/${id}`, { method: "DELETE" }),
};

export const KioskAPI = {
  unlockKioskStaff: (password) => api(`/kiosk/staff-unlock`, { method: "POST", body: { password } }),
};

// Kiosk devices (manager only, checked on the server).
export const KioskManagerAPI = {
  list: () => api(`/manager/kiosks`),
  register: (label, cinemaId) => api(`/manager/kiosks`, { method: "POST", body: { label, cinemaId } }),
  setupCode: (id) => api(`/manager/kiosks/${id}/setup-code`, { method: "POST" }),
  assign: (id, cinemaId) => api(`/manager/kiosks/${id}/cinema`, { method: "POST", body: { cinemaId } }),
  lock: (id, reason, lockedUntil) => api(`/manager/kiosks/${id}/lock`, { method: "POST", body: { reason, lockedUntil } }),
  unlock: (id) => api(`/manager/kiosks/${id}/unlock`, { method: "POST" }),
  revoke: (id) => api(`/manager/kiosks/${id}/revoke`, { method: "POST" }),
};

export const BookingsAPI = {
  create: (b) => api(`/bookings`, { method: "POST", body: b }),
  // Server-side price (same calculation as create). Public.
  // { showtimeId, showSeatIds, food, couponCode } ->
  // { seatTotal, foodTotal, subtotal, discountPct, discount, total, coupon }
  quote: (payload) => api(`/bookings/quote`, { method: "POST", body: payload }),
  mine: () => api(`/bookings/mine`),
  get: (id) => api(`/bookings/${id}`),
  // test only: a new kiosk token (the previous QR stops working)
  issueKioskQr: (id) => api(`/bookings/${id}/kiosk-ticket/issue`, { method: "POST" }),
  cancel: (id) => api(`/bookings/${id}/cancel`, { method: "POST" }),
};

// Promo codes: check(code) -> { valid, code, pct, reason? }. Rate limited
// on the server (10 per minute) -> error with status 429.
export const CouponsAPI = {
  check: (code) => api(`/coupons/check`, { method: "POST", body: { code } }),
  // manager: list() -> { today, coupons[] }; remove() answers 409 while a booking or offer uses it
  list: () => api(`/coupons`),
  create: (c) => api(`/coupons`, { method: "POST", body: c }),
  update: (id, c) => api(`/coupons/${id}`, { method: "PUT", body: c }),
  remove: (id) => api(`/coupons/${id}`, { method: "DELETE" }),
};

// Offers & Promotions. list() is public: { offers[] } to show right now.
// all() and the writes are manager-only.
export const OffersAPI = {
  list: () => api(`/offers`),
  all: () => api(`/offers/all`),
  create: (o) => api(`/offers`, { method: "POST", body: o }),
  update: (id, o) => api(`/offers/${id}`, { method: "PUT", body: o }),
  remove: (id) => api(`/offers/${id}`, { method: "DELETE" }),
};

// Cinema branches (Locations). list() is public: { branches[] }, active only.
export const BranchesAPI = {
  list: () => api(`/branches`),
  all: () => api(`/branches/all`),
  create: (b) => api(`/branches`, { method: "POST", body: b }),
  update: (id, b) => api(`/branches/${id}`, { method: "PUT", body: b }),
  remove: (id) => api(`/branches/${id}`, { method: "DELETE" }),
  // Closure requests (routes/branchClosure.js): a branch status changes only when a SUPERADMIN approves.
  requestClosure: (id, body) => api(`/branches/${id}/closure-requests`, { method: "POST", body }),
  closureRequests: () => api(`/branch-closure-requests`),
  approveClosure: (rid) => api(`/branch-closure-requests/${rid}/approve`, { method: "POST" }),
  rejectClosure: (rid) => api(`/branch-closure-requests/${rid}/reject`, { method: "POST" }),
};

// Branch managers: which cinema each MANAGER is limited to (SUPERADMIN only). cinemaId null = head manager.
// Staff till (routes/pos.js). The server prices every sale itself; a sale carries item ids, quantities and the cash given.
const qs = (params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null)).toString();
  return q ? `?${q}` : "";
};

export const PosAPI = {
  menu: () => api(`/pos/menu`),
  sell: (body) => api(`/pos/sales`, { method: "POST", body }),
  sales: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null)).toString();
    return api(`/pos/sales${qs ? "?" + qs : ""}`);
  },
  sale: (id) => api(`/pos/sales/${id}`),
  report: (params = {}) => api(`/pos/reports/summary${qs(params)}`),
  dailyClose: (params = {}) => api(`/pos/reports/daily-close${qs(params)}`),
  // Voids (routes/posVoid.js): the cashier asks and confirms the cash refund; a manager or Superadmin decides.
  askVoid: (saleId, reason) => api(`/pos/sales/${saleId}/void-requests`, { method: "POST", body: { reason } }),
  voidRequests: (params = {}) => api(`/pos/void-requests${qs(params)}`),
  cancelVoid: (id) => api(`/pos/void-requests/${id}/cancel`, { method: "POST" }),
  approveVoid: (id, note) => api(`/pos/void-requests/${id}/approve`, { method: "POST", body: note ? { note } : {} }),
  rejectVoid: (id, note) => api(`/pos/void-requests/${id}/reject`, { method: "POST", body: { note } }),
  revokeVoid: (id, note) => api(`/pos/void-requests/${id}/revoke`, { method: "POST", body: note ? { note } : {} }),
  withdrawVoid: (id, note) => api(`/pos/void-requests/${id}/withdraw`, { method: "POST", body: { note } }),
  reassignVoid: (id, body) => api(`/pos/void-requests/${id}/reassign`, { method: "POST", body }),
  completeVoid: (id) => api(`/pos/void-requests/${id}/complete`, { method: "POST" }),
  voidSlip: (id) => api(`/pos/voids/${id}`),
  staff: (params = {}) => api(`/pos/staff${qs(params)}`),
};

// Operational status (Superadmin; till activity also for managers of their own cinema). Process-local figures: see the response's `scope`.
export const OpsAPI = {
  summary: () => api(`/ops/summary`),
  tills: () => api(`/ops/tills`),
};

// In-app notifications: derived by the server from existing requests (nothing is stored). Staff only.
export const NotificationsAPI = {
  list: () => api(`/notifications`),
};

// Live dashboard: today's POS, online bookings, screenings, branches, operations (read-only; a branch manager gets only their cinema).
export const LiveAPI = {
  get: () => api(`/dashboard/live`),
};

// Telegram (Superadmin): send-only to one private admin chat, set up on the server. Never returns the token or the chat id.
export const TelegramAPI = {
  status: () => api(`/telegram/status`),
  test: () => api(`/telegram/test`, { method: "POST", body: {} }),
  report: () => api(`/telegram/report`, { method: "POST", body: {} }),
  hrSummary: () => api(`/telegram/hr-summary`, { method: "POST", body: {} }),
};

// HR portal (HR-1): employee profiles and branch assignments. HR and Superadmin write and see private fields; a manager reads a roster of their cinema.
const hrQuery = (o) => { const p = new URLSearchParams(); Object.entries(o || {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") p.set(k, v); }); const s = p.toString(); return s ? `?${s}` : ""; };
// Binary calls (the private employee photo): a PUT of the picture bytes, a GET that returns the picture as a Blob. Errors look exactly like api() errors.
async function apiBinary(path, { method = "GET", body, json = false } = {}) {
  const headers = {};
  if (Auth.token) headers.Authorization = `Bearer ${Auth.token}`;
  if (body) headers["Content-Type"] = body.type || "application/octet-stream";
  const res = await fetch(`${API_BASE}/api${path}`, { method, headers, body });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || "Something went wrong");
    err.status = res.status; err.code = data.code; err.data = data;
    throw err;
  }
  return json ? res.json() : res.blob();
}

export const HrAPI = {
  meta: () => api(`/hr/meta`),
  overview: () => api(`/hr/overview`), // HR-5a: counts only, read-only
  list: (filters) => api(`/hr/employees${hrQuery(filters)}`),
  get: (id) => api(`/hr/employees/${id}`),
  create: (b) => api(`/hr/employees`, { method: "POST", body: b }),
  update: (id, b) => api(`/hr/employees/${id}`, { method: "PUT", body: b }),
  setStatus: (id, status) => api(`/hr/employees/${id}/status`, { method: "POST", body: { status } }),
  end: (id, b) => api(`/hr/employees/${id}/end`, { method: "POST", body: b }),
  transfer: (id, b) => api(`/hr/employees/${id}/assignments`, { method: "POST", body: b }),
  correct: (id, b) => api(`/hr/employees/${id}/assignments/correct`, { method: "POST", body: b }),
  assignments: (id) => api(`/hr/employees/${id}/assignments`),
  history: (id) => api(`/hr/employees/${id}/history`),
  linkCandidates: (q) => api(`/hr/employees/link-candidates${hrQuery({ q })}`),
  link: (id, userId) => api(`/hr/employees/${id}/account-link`, { method: "POST", body: { userId } }),
  unlink: (id) => api(`/hr/employees/${id}/account-unlink`, { method: "POST", body: {} }),
  // HR-2 rosters. saveShifts and cancelShifts are all-or-nothing and count as ONE write for the rate limit.
  roster: (cinemaId, week) => api(`/hr/roster${hrQuery({ cinemaId, week })}`),
  saveShifts: (shifts) => api(`/hr/roster/shifts`, { method: "POST", body: { shifts } }),
  editShift: (id, b) => api(`/hr/shifts/${id}`, { method: "PUT", body: b }),
  cancelShifts: (ids, reason) => api(`/hr/roster/shifts/cancel`, { method: "POST", body: { ids, reason } }),
  copyWeek: (b) => api(`/hr/roster/copy`, { method: "POST", body: b }),
  // HR-3 attendance. Check-in and check-out are stamped by the SERVER: no time is ever sent for them.
  attendance: (cinemaId, from, to) => api(`/hr/attendance${hrQuery({ cinemaId, from, to })}`),
  checkIn: (shiftId) => api(`/hr/attendance/check-in`, { method: "POST", body: { shiftId } }),
  checkOut: (shiftId, version) => api(`/hr/attendance/check-out`, { method: "POST", body: { shiftId, version } }),
  excuse: (shiftId, reason) => api(`/hr/attendance/excuse`, { method: "POST", body: { shiftId, reason } }),
  correctAttendance: (shiftId, b) => api(`/hr/attendance/shifts/${shiftId}`, { method: "PUT", body: b }),
  voidAttendance: (id, b) => api(`/hr/attendance/${id}/void`, { method: "POST", body: b }),
  // HR-4a cards and private photos. The QR token is in the answer to issueCard / reissueCard ONLY: keep it in memory, never in storage, never in a URL, never logged.
  card: (id) => api(`/hr/employees/${id}/card`),
  issueCard: (id) => api(`/hr/employees/${id}/card`, { method: "POST", body: {} }),
  reissueCard: (id, reason) => api(`/hr/employees/${id}/card/reissue`, { method: "POST", body: { reason } }),
  revokeCard: (id, reason) => api(`/hr/employees/${id}/card/revoke`, { method: "POST", body: { reason } }),
  scanCard: (token, cinemaId) => api(`/hr/attendance/scan`, { method: "POST", body: { token, cinemaId } }), // the QR text goes in the body only, never in a URL
  confirmScan: (ticket) => api(`/hr/attendance/scan/confirm`, { method: "POST", body: { ticket } }),
  cardPrinted: (id, layout) => api(`/hr/employees/${id}/card/printed`, { method: "POST", body: { layout } }),
  photo: (id) => apiBinary(`/hr/employees/${id}/photo`),
  uploadPhoto: (id, blob) => apiBinary(`/hr/employees/${id}/photo`, { method: "PUT", body: blob, json: true }),
};

export const UsersAPI = {
  managers: () => api(`/users/managers`),
  setCinema: (id, cinemaId) => api(`/users/${id}/cinema`, { method: "PUT", body: { cinemaId } }),
  staff: () => api(`/users/staff`),
  create: (body) => api(`/users`, { method: "POST", body }),
  setRole: (id, body) => api(`/users/${id}/role`, { method: "PUT", body }),
  // Account lifecycle (Superadmin). act: suspend | reactivate | deactivate | reset-password | revoke-sessions
  impact: (id) => api(`/users/${id}/lifecycle-impact`),
  history: (id) => api(`/users/${id}/history`),
  lifecycle: (id, act, body) => api(`/users/${id}/${act}`, { method: "POST", body }),
};

// Shared image upload (manager). Sends the file's raw bytes; the server checks
// the type from the bytes (JPG/PNG/WebP only) and the size (1 MB max).
export const ImagesAPI = {
  async upload(file) {
    const headers = { "Content-Type": "application/octet-stream" };
    if (Auth.token) headers.Authorization = `Bearer ${Auth.token}`;
    const res = await fetch(`${API_BASE}/api/images`, { method: "POST", headers, body: file });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data; // { id, imageUrl: "/api/images/12", mime, bytes }
  },
};

export const FavoritesAPI = {
  list: () => api(`/favorites`),
  add: (movieId) => api(`/favorites/${movieId}`, { method: "POST" }),
  remove: (movieId) => api(`/favorites/${movieId}`, { method: "DELETE" }),
};

// Snacks & drinks (concessions)
export const ConcessionsAPI = {
  list: () => api(`/concessions`),
  listAll: () => api(`/concessions?all=1`),
  // manager
  create: (i) => api(`/concessions`, { method: "POST", body: i }),
  update: (id, i) => api(`/concessions/${id}`, { method: "PUT", body: i }),
  remove: (id) => api(`/concessions/${id}`, { method: "DELETE" }),
};

export const AcledaAPI = {
  status: () => api(`/acleda/status`),
  pay: (bookingId) => api(`/acleda/pay/${bookingId}`, { method: "POST" }),
  check: (bookingId) => api(`/acleda/check/${bookingId}`),
};

// Homepage banner: list is public, save is manager-only
export const BannersAPI = {
  list: () => api(`/banners`),
  save: (movieIds) => api(`/banners`, { method: "PUT", body: { movieIds } }),
};

// Bakong KHQR (live mode): is it on, and has this booking been paid?
// check() returns { status: "PENDING" | "PAID" | "EXPIRED", expiresAt }.
export const BakongAPI = {
  status: () => api(`/bakong/status`),
  check: (bookingId) => api(`/bakong/check/${bookingId}`),
};

// Homepage promo popups (Manager → Popup). active() and images are public;
// everything else is manager-only on the server.
export const PopupsAPI = {
  active: () => api(`/popups/active`),
  list: () => api(`/popups`),
  create: (popup) => api(`/popups`, { method: "POST", body: popup }),
  update: (id, popup) => api(`/popups/${id}`, { method: "PUT", body: popup }),
  remove: (id) => api(`/popups/${id}`, { method: "DELETE" }),
  // Sends the file's raw bytes; the server checks the type from the bytes
  // (JPG/PNG/WebP only) and the size (1 MB max).
  async uploadImage(file) {
    const headers = { "Content-Type": "application/octet-stream" };
    if (Auth.token) headers.Authorization = `Bearer ${Auth.token}`;
    const res = await fetch(`${API_BASE}/api/popups/image`, { method: "POST", headers, body: file });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data; // { imageUrl: "/api/popups/image/12", mime, bytes }
  },
};

// Images uploaded to our own API are stored as "/api/..." paths. Prefix the
// API host so they also load when the backend is on another domain.
export const assetUrl = (url) => (url && url.startsWith("/api/") ? `${API_BASE}${url}` : url);

export const ManagerAPI = {
  dashboard: () => api(`/manager/dashboard`),
  bookings: () => api(`/manager/bookings`),
  customers: () => api(`/manager/customers`),
  occupancy: () => api(`/manager/occupancy`),
  reports: () => api(`/manager/reports`),
};

export const AuthAPI = {
  login: (email, password) =>
    api(`/auth/login`, { method: "POST", body: { email, password } }),
  register: (payload) => api(`/auth/register`, { method: "POST", body: payload }),
  google: (credential) => api(`/auth/google`, { method: "POST", body: { credential } }),
  me: () => api(`/auth/me`),
  changePassword: (currentPassword, newPassword) => api(`/auth/change-password`, { method: "POST", body: { currentPassword, newPassword } }),
};