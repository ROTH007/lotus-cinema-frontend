// Staff account lifecycle: the pure parts (statuses, which actions each status allows, what the server's answers mean in English and
// Khmer, the password rules). The server decides everything; this only mirrors it so the screen can explain itself.
// The HR Portal will import this file rather than copy it.

export const MIN_PASSWORD = 15; // characters, counted as characters (a Khmer letter or an emoji counts once)
export const MAX_PASSWORD = 128;
export const REASON_MIN = 10;
export const REASON_MAX = 500;

const chars = (s) => Array.from(String(s)).length;

// null when the password is acceptable, else the server's error code (same codes, same limits as backend/utils/password.js)
export function passwordProblem(pw, others = []) {
  if (typeof pw !== "string") return "PASSWORD_REQUIRED";
  const n = chars(pw);
  if (n < MIN_PASSWORD) return "PASSWORD_TOO_SHORT";
  if (n > MAX_PASSWORD) return "PASSWORD_TOO_LONG";
  if (pw.includes("\u0000") || pw.trim() === "") return "PASSWORD_INVALID";
  const low = pw.toLowerCase();
  if (others.some((o) => typeof o === "string" && o && low === o.toLowerCase())) return "PASSWORD_REUSED";
  return null;
}

export const STATUS_BADGE = {
  ACTIVE: { en: "Active", km: "សកម្ម", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40" },
  SUSPENDED: { en: "Suspended", km: "ផ្អាក", cls: "bg-amber-500/15 text-amber-300 border-amber-500/40" },
  DEACTIVATED: { en: "Deactivated", km: "បិទគណនី", cls: "bg-gray-500/20 text-gray-300 border-gray-500/40" },
};
export const STATUS_FILTERS = ["ALL", "ACTIVE", "SUSPENDED", "DEACTIVATED"];

// One entry per action: the words, whether it is dangerous, and what the server will ask for.
export const ACTIONS = {
  suspend: { en: "Suspend account", km: "ផ្អាកគណនី", danger: true, confirmEn: "Suspend", confirmKm: "ផ្អាក" },
  reactivate: { en: "Reactivate account", km: "បើកគណនីឡើងវិញ", danger: false, confirmEn: "Reactivate", confirmKm: "បើកឡើងវិញ" },
  deactivate: { en: "Deactivate account", km: "បិទគណនី", danger: true, confirmEn: "Deactivate", confirmKm: "បិទគណនី" },
  "reset-password": { en: "Reset password", km: "កំណត់ពាក្យសម្ងាត់ឡើងវិញ", danger: true, confirmEn: "Reset password", confirmKm: "កំណត់ឡើងវិញ" },
  "revoke-sessions": { en: "Sign out everywhere", km: "ចាកចេញពីគ្រប់ឧបករណ៍", danger: true, confirmEn: "Sign out everywhere", confirmKm: "ចាកចេញពីគ្រប់ឧបករណ៍" },
  history: { en: "History", km: "ប្រវត្តិ", danger: false },
};

// The actions the menu offers for a row. Never any on your own account (the server refuses them too).
export function actionsFor(user, { self = false } = {}) {
  if (self || !user) return [];
  const byStatus = {
    ACTIVE: ["suspend", "reset-password", "revoke-sessions", "history", "deactivate"],
    SUSPENDED: ["reactivate", "reset-password", "revoke-sessions", "history", "deactivate"],
    DEACTIVATED: ["reactivate", "history"],
  };
  const list = byStatus[user.status] || ["history"];
  // a Superadmin's password is never reset from here
  return user.role === "SUPERADMIN" ? list.filter((a) => a !== "reset-password") : list;
}

// Mirrors backend/accounts/lifecycle.js
export const needsReauth = (action, user) => ["reactivate", "deactivate", "reset-password"].includes(action) || user?.role === "SUPERADMIN";
export const needsUsername = (action, user) => action === "deactivate" || action === "reset-password" || (action === "reactivate" && user?.status === "DEACTIVATED");
export const needsNewPassword = (action, user) => action === "reset-password" || (action === "reactivate" && user?.status === "DEACTIVATED");

// What a person should read for each answer the server can give. `fallback` is the server's own sentence (English).
const MESSAGES = {
  REASON_REQUIRED: ["Say why: a reason of 10 to 500 characters.", "សូមបញ្ជាក់មូលហេតុ៖ ពី ១០ ដល់ ៥០០ តួអក្សរ។"],
  CONFIRMATION_MISMATCH: ["Type the account name exactly to confirm.", "សូមវាយឈ្មោះគណនីឱ្យត្រឹមត្រូវដើម្បីបញ្ជាក់។"],
  REAUTH_FAILED: ["Your own password is not right.", "ពាក្យសម្ងាត់របស់អ្នកមិនត្រឹមត្រូវទេ។"],
  REAUTH_UNAVAILABLE: ["This action needs your own password, and your account has none (Google sign-in only). Ask another Superadmin.", "សកម្មភាពនេះត្រូវការពាក្យសម្ងាត់របស់អ្នក ប៉ុន្តែគណនីរបស់អ្នកមិនមាន។ សូមសុំ Superadmin ម្នាក់ទៀត។"],
  TOO_MANY_ATTEMPTS: ["Too many wrong passwords. Wait a few minutes and try again.", "ពាក្យសម្ងាត់ខុសច្រើនពេក។ សូមរង់ចាំបន្តិច រួចព្យាយាមម្តងទៀត។"],
  SELF_ACTION: ["You cannot do this to your own account.", "អ្នកមិនអាចធ្វើដូច្នេះលើគណនីរបស់អ្នកឯងបានទេ។"],
  SUPERADMIN_LOCKED: ["A Superadmin password cannot be reset here.", "មិនអាចកំណត់ពាក្យសម្ងាត់ Superadmin ឡើងវិញនៅទីនេះបានទេ។"],
  LAST_SUPERADMIN: ["This is the last active Superadmin. Make another Superadmin active first.", "នេះជា Superadmin សកម្មចុងក្រោយ។ សូមធ្វើឱ្យ Superadmin ម្នាក់ទៀតសកម្មជាមុន។"],
  BAD_STATE: ["That action does not apply to the account's current status. Refresh and look again.", "សកម្មភាពនេះមិនអាចអនុវត្តលើស្ថានភាពបច្ចុប្បន្នបានទេ។ សូមផ្ទុកទំព័រឡើងវិញ។"],
  CHANGED: ["The account changed at the same moment. Look again.", "គណនីបានប្តូរក្នុងពេលតែមួយ។ សូមមើលម្តងទៀត។"],
  HAS_OPEN_VOID_REQUESTS: ["This account still has open void requests. Suspend it now, resolve them in Voids, then deactivate.", "គណនីនេះនៅមានសំណើលុបការលក់ដែលមិនទាន់បិទ។ សូមផ្អាកវាសិន ដោះស្រាយក្នុង «ការលុបការលក់» រួចបិទគណនី។"],
  TEMPORARY_PASSWORD_REQUIRED: ["Choose a temporary password: type one or let the system generate one.", "សូមជ្រើសពាក្យសម្ងាត់បណ្ដោះអាសន្ន៖ វាយខ្លួនឯង ឬឱ្យប្រព័ន្ធបង្កើត។"],
  PASSWORD_TOO_SHORT: [`The password must be at least ${MIN_PASSWORD} characters.`, `ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ${MIN_PASSWORD} តួអក្សរ។`],
  PASSWORD_TOO_LONG: [`The password can be at most ${MAX_PASSWORD} characters.`, `ពាក្យសម្ងាត់អាចមានយ៉ាងច្រើន ${MAX_PASSWORD} តួអក្សរ។`],
  PASSWORD_INVALID: ["That password is not allowed.", "ពាក្យសម្ងាត់នេះមិនត្រូវបានអនុញ្ញាតទេ។"],
  PASSWORD_REUSED: ["Choose a password that is different from your username, email and current password.", "សូមជ្រើសពាក្យសម្ងាត់ដែលខុសពីឈ្មោះគណនី អ៊ីមែល និងពាក្យសម្ងាត់បច្ចុប្បន្ន។"],
  PASSWORD_REQUIRED: ["A password is required.", "ត្រូវការពាក្យសម្ងាត់។"],
  WRONG_PASSWORD: ["The current password is not right.", "ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវទេ។"],
  NOT_FOUND: ["Staff account not found.", "រកមិនឃើញគណនីបុគ្គលិកទេ។"],
  NOT_ALLOWED: ["Only a Superadmin can manage accounts.", "មានតែ Superadmin ប៉ុណ្ណោះដែលអាចគ្រប់គ្រងគណនីបាន។"],
  ACCOUNT_CHECK_UNAVAILABLE: ["The server could not check accounts right now. Please try again.", "ម៉ាស៊ីនមេពិនិត្យគណនីមិនបានឥឡូវនេះទេ។ សូមព្យាយាមម្តងទៀត។"],
  LIFECYCLE_NOT_SUPPORTED_ON_ORACLE: ["Account actions are not available on this database.", "សកម្មភាពលើគណនីមិនមានលើមូលដ្ឋានទិន្នន័យនេះទេ។"],
  // sign-in and session endings
  SESSION_REVOKED: ["Your session was ended. Please sign in again.", "សម័យចូលរបស់អ្នកត្រូវបានបញ្ចប់។ សូមចូលម្ដងទៀត។"],
  SESSION_EXPIRED: ["Your session has expired. Please sign in again.", "សម័យចូលរបស់អ្នកបានផុតកំណត់។ សូមចូលម្ដងទៀត។"],
  ACCOUNT_SUSPENDED: ["This account is suspended. Contact your administrator.", "គណនីនេះត្រូវបានផ្អាក។ សូមទាក់ទងអ្នកគ្រប់គ្រង។"],
  ACCOUNT_DEACTIVATED: ["This account has been deactivated. Contact your administrator.", "គណនីនេះត្រូវបានបិទ។ សូមទាក់ទងអ្នកគ្រប់គ្រង។"],
  ACCOUNT_INACTIVE: ["This account cannot be used. Contact your administrator.", "មិនអាចប្រើគណនីនេះបានទេ។ សូមទាក់ទងអ្នកគ្រប់គ្រង។"],
  PASSWORD_EXPIRED: ["The temporary password has expired. Ask your administrator for a new one.", "ពាក្យសម្ងាត់បណ្ដោះអាសន្នបានផុតកំណត់។ សូមសុំអ្នកគ្រប់គ្រងឱ្យផ្ដល់ថ្មី។"],
  PASSWORD_CHANGE_REQUIRED: ["You must set a new password before you can continue.", "អ្នកត្រូវកំណត់ពាក្យសម្ងាត់ថ្មីមុនពេលបន្ត។"],
};
export const KNOWN_CODES = Object.keys(MESSAGES);

// A sentence for an error from the API (or a flash left by a session that ended). Unknown codes show the server's own sentence.
export function accountMessage(codeOrError, t, fallback) {
  const code = typeof codeOrError === "string" ? codeOrError : codeOrError?.code;
  const m = MESSAGES[code];
  if (m) return t(m[0], m[1]);
  return (typeof codeOrError === "object" && codeOrError?.message) || fallback || t("Something went wrong. Please try again.", "មានបញ្ហា។ សូមព្យាយាមម្តងទៀត។");
}

// Audit event names shown in the history drawer.
export const EVENT_LABELS = {
  ACCOUNT_SUSPENDED: ["Suspended", "បានផ្អាក"],
  ACCOUNT_REACTIVATED: ["Reactivated", "បានបើកឡើងវិញ"],
  ACCOUNT_DEACTIVATED: ["Deactivated", "បានបិទគណនី"],
  ACCOUNT_PASSWORD_RESET: ["Password reset", "បានកំណត់ពាក្យសម្ងាត់ឡើងវិញ"],
  ACCOUNT_SESSIONS_REVOKED: ["Signed out everywhere", "បានចាកចេញពីគ្រប់ឧបករណ៍"],
  USER_CREATED: ["Account created", "បានបង្កើតគណនី"],
  USER_ROLE_CHANGED: ["Role changed", "បានប្ដូរតួនាទី"],
  LOGIN_OK: ["Signed in", "បានចូល"],
  LOGIN_FAILED: ["Wrong password", "ពាក្យសម្ងាត់ខុស"],
  LOGIN_LOCKED: ["Locked after wrong passwords", "ជាប់សោបន្ទាប់ពីពាក្យសម្ងាត់ខុស"],
  LOGIN_BLOCKED_STATUS: ["Sign-in refused (account not active)", "ការចូលត្រូវបានបដិសេធ (គណនីមិនសកម្ម)"],
  PASSWORD_CHANGED: ["Password changed", "បានប្ដូរពាក្យសម្ងាត់"],
  PASSWORD_CHANGE_FAILED: ["Wrong current password when changing", "ពាក្យសម្ងាត់បច្ចុប្បន្នខុសពេលប្ដូរ"],
  REAUTH_FAILED: ["Wrong password on a confirmation", "ពាក្យសម្ងាត់ខុសពេលបញ្ជាក់"],
};
export const eventLabel = (action, t) => (EVENT_LABELS[action] ? t(...EVENT_LABELS[action]) : action);
