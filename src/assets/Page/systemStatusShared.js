// Pure logic for System Status (Superadmin) and the connection chip on Manager → Kiosks. The server decides what each state means;
// this only words it, in English and Khmer, and shapes the numbers. Nothing here changes any data.
import { EVENT_LABELS } from "./accountShared.js";

export const REFRESH_MS = 30_000;

// ---- kiosk connection state (from the server: LOCKED, INACTIVE, UNKNOWN, ONLINE, STALE, OFFLINE)
export const KIOSK_STATES = {
  ONLINE: { en: "Online", km: "តភ្ជាប់", cls: "bg-[#00D9FF]/10 text-[#00D9FF] border-[#00D9FF]/30", hint: ["Reached the server within the last 3 minutes.", "បានទាក់ទងម៉ាស៊ីនមេក្នុងរយៈពេល ៣ នាទីចុងក្រោយ។"] },
  STALE: { en: "Stale", km: "យឺត", cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30", hint: ["Last heard 3 to 10 minutes ago.", "ទាក់ទងចុងក្រោយ ៣ ទៅ ១០ នាទីមុន។"] },
  OFFLINE: { en: "Offline", km: "ដាច់ទំនាក់ទំនង", cls: "bg-red-600/10 text-red-400 border-red-600/30", hint: ["Not heard for more than 10 minutes, or never.", "មិនទាន់ទាក់ទងលើសពី ១០ នាទី ឬមិនធ្លាប់។"] },
  UNKNOWN: { en: "Unknown – update required", km: "មិនស្គាល់ – ត្រូវធ្វើបច្ចុប្បន្នភាព", cls: "bg-purple-500/10 text-purple-300 border-purple-500/30", hint: ["This kiosk's agent is older than 0.2.0 and sends no heartbeat, so its connection cannot be known. Update the agent on that PC.", "កម្មវិធីនៅម៉ាស៊ីននេះចាស់ជាងកំណែ ០.២.០ និងមិនផ្ញើសញ្ញាជីពចរ ដូច្នេះមិនអាចដឹងស្ថានភាពតភ្ជាប់បានទេ។ សូមធ្វើបច្ចុប្បន្នភាពកម្មវិធីនៅកុំព្យូទ័រនោះ។"] },
  LOCKED: { en: "Locked", km: "ជាប់សោ", cls: "bg-gray-700/40 text-gray-200 border-gray-500/40", hint: ["A manager locked this kiosk.", "អ្នកគ្រប់គ្រងបានចាក់សោម៉ាស៊ីននេះ។"] },
  INACTIVE: { en: "Not in service", km: "មិនដំណើរការ", cls: "bg-gray-700/40 text-gray-400 border-gray-600/40", hint: ["Not set up, waiting for a branch, or revoked.", "មិនទាន់ដំឡើង រង់ចាំសាខា ឬត្រូវបានដកសិទ្ធិ។"] },
};
export const kioskState = (state) => KIOSK_STATES[state] || KIOSK_STATES.OFFLINE;
export const CONNECTION_NOTE = ["Online means the agent on that PC reached the server recently. It does not say the printer or the scanner works.", "«តភ្ជាប់» មានន័យថាកម្មវិធីនៅកុំព្យូទ័រនោះបានទាក់ទងម៉ាស៊ីនមេថ្មីៗ។ វាមិនប្រាប់ថាម៉ាស៊ីនបោះពុម្ព ឬម៉ាស៊ីនស្កេនដំណើរការទេ។"];

// ---- till activity (when the till last made a request; NOT whether it is connected)
export const TILL_ACTIVITY = {
  ACTIVE: { en: "Active", km: "កំពុងប្រើ", cls: "bg-[#00D9FF]/10 text-[#00D9FF] border-[#00D9FF]/30", hint: ["Made a request in the last 2 minutes.", "បានធ្វើសំណើក្នុង ២ នាទីចុងក្រោយ។"] },
  IDLE: { en: "Idle", km: "ទំនេរ", cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30", hint: ["Last request 2 to 15 minutes ago.", "សំណើចុងក្រោយ ២ ទៅ ១៥ នាទីមុន។"] },
  QUIET: { en: "Quiet", km: "ស្ងាត់", cls: "bg-gray-700/40 text-gray-300 border-gray-600/40", hint: ["No request for more than 15 minutes.", "គ្មានសំណើលើសពី ១៥ នាទី។"] },
};
export const tillActivity = (a) => TILL_ACTIVITY[a] || TILL_ACTIVITY.QUIET;
export const ACTIVITY_NOTE = ["Activity is the time of the till's last request. A quiet till may be idle, closed or offline: this screen cannot tell which, and it does not measure connectivity.", "សកម្មភាពគឺពេលវេលានៃសំណើចុងក្រោយរបស់ម៉ាស៊ីនលក់។ ម៉ាស៊ីនស្ងាត់អាចទំនេរ បិទ ឬដាច់អ៊ីនធឺណិត៖ អេក្រង់នេះមិនអាចប្រាប់បានទេ ហើយវាមិនវាស់ការតភ្ជាប់ទេ។"];

export const PROCESS_NOTE = [
  "These figures live in the memory of this server process. They start again from zero when the server restarts (a deploy, a crash, or the free host waking the service) and each instance counts for itself. The security events and the kiosk states come from the database and are not reset.",
  "តួលេខទាំងនេះស្ថិតនៅក្នុងអង្គចងចាំនៃដំណើរការម៉ាស៊ីនមេនេះ។ វាចាប់ផ្ដើមពីសូន្យម្ដងទៀតពេលម៉ាស៊ីនមេចាប់ផ្ដើមឡើងវិញ (ការដាក់ឱ្យប្រើ ការគាំង ឬពេលម៉ាស៊ីនមេឥតគិតថ្លៃភ្ញាក់ឡើង)។ ព្រឹត្តិការណ៍សុវត្ថិភាព និងស្ថានភាពម៉ាស៊ីនសេវាខ្លួនឯង មកពីមូលដ្ឋានទិន្នន័យ ហើយមិនត្រូវបានកំណត់ឡើងវិញទេ។",
];

// ---- numbers and ages
export function age(seconds, t) {
  if (seconds === null || seconds === undefined) return t("never", "មិនធ្លាប់");
  if (seconds < 5) return t("just now", "ឥឡូវនេះ");
  if (seconds < 60) return t(`${seconds} s ago`, `${seconds} វិនាទីមុន`);
  if (seconds < 3600) { const m = Math.round(seconds / 60); return t(`${m} min ago`, `${m} នាទីមុន`); }
  if (seconds < 86400) { const h = Math.round(seconds / 360) / 10; return t(`${h} h ago`, `${h} ម៉ោងមុន`); }
  const d = Math.round(seconds / 8640) / 10; return t(`${d} days ago`, `${d} ថ្ងៃមុន`);
}
export function uptime(seconds, t) {
  if (seconds === null || seconds === undefined) return "—";
  if (seconds < 60) return t(`${seconds} s`, `${seconds} វិនាទី`);
  if (seconds < 3600) { const m = Math.floor(seconds / 60); return t(`${m} min`, `${m} នាទី`); }
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60);
  return h < 48 ? t(`${h} h ${m} min`, `${h} ម៉ោង ${m} នាទី`) : t(`${Math.floor(h / 24)} days ${h % 24} h`, `${Math.floor(h / 24)} ថ្ងៃ ${h % 24} ម៉ោង`);
}
export const ms = (v) => (v === null || v === undefined ? "—" : v >= 5000 ? "> 5000 ms" : `${v} ms`);
export const pct = (v) => (v === null || v === undefined ? "—" : `${v}%`);

// ---- health: one tone for each check, and one overall
// tone: ok | warn | bad | none
export function healthChecks(h) {
  if (!h) return [];
  const sweep = { ok: ["ok", ["Running", "កំពុងដំណើរការ"]], starting: ["warn", ["Starting", "កំពុងចាប់ផ្ដើម"]], failing: ["bad", ["Not running", "មិនដំណើរការ"]], "n/a": ["none", ["Not used (payments not connected)", "មិនប្រើ (មិនទាន់ភ្ជាប់ការទូទាត់)"]] }[h.sweep] || ["warn", [String(h.sweep), String(h.sweep)]];
  const sec = { ready: ["ok", ["Ready", "រួចរាល់"]], missing: ["bad", ["Missing: every sign-in is refused", "ខ្វះ៖ ការចូលទាំងអស់ត្រូវបានបដិសេធ"]], unknown: ["warn", ["Could not check", "មិនអាចពិនិត្យបាន"]] }[h.accountSecurity] || ["warn", [String(h.accountSecurity), String(h.accountSecurity)]];
  return [
    { key: "db", title: ["Database", "មូលដ្ឋានទិន្នន័យ"], tone: h.db === "up" ? "ok" : "bad", text: h.db === "up" ? ["Answering", "កំពុងឆ្លើយតប"] : ["Not answering", "មិនឆ្លើយតប"], extra: h.dbPingMs },
    { key: "security", title: ["Account security", "សុវត្ថិភាពគណនី"], tone: sec[0], text: sec[1] },
    { key: "sweep", title: ["Booking hold sweep", "ការសម្អាតកក់ទុក"], tone: sweep[0], text: sweep[1] },
  ];
}
export const overallTone = (h) => { const c = healthChecks(h); return c.some((x) => x.tone === "bad") ? "bad" : c.some((x) => x.tone === "warn") ? "warn" : "ok"; };
export const TONE = {
  ok: "text-[#00D9FF] border-[#00D9FF]/30 bg-[#00D9FF]/5",
  warn: "text-yellow-400 border-yellow-500/30 bg-yellow-500/5",
  bad: "text-red-400 border-red-600/40 bg-red-600/5",
  none: "text-gray-400 border-white/10 bg-white/5",
};

// ---- security events
const EXTRA_EVENTS = {
  GOOGLE_LOGIN_FAILED: ["Google sign-in refused", "ការចូលតាម Google ត្រូវបានបដិសេធ"],
  ACCESS_DENIED: ["Access denied (wrong role)", "ត្រូវបានបដិសេធ (តួនាទីមិនត្រឹមត្រូវ)"],
  DEVICE_AUTH_FAILED: ["Kiosk signature refused", "ហត្ថលេខាម៉ាស៊ីនសេវាខ្លួនឯងត្រូវបានបដិសេធ"],
  DEVICE_AUTH_RATE_LIMITED: ["Kiosk requests limited (too many bad tries)", "សំណើម៉ាស៊ីនសេវាខ្លួនឯងត្រូវបានកំណត់ (ព្យាយាមខុសច្រើន)"],
  ENROLL_FAILED: ["Kiosk set-up refused", "ការដំឡើងម៉ាស៊ីនសេវាខ្លួនឯងត្រូវបានបដិសេធ"],
  POS_VOID_REFUSED: ["Void request refused", "សំណើលុបត្រូវបានបដិសេធ"],
};
export const eventName = (action, t) => { const l = EVENT_LABELS[action] || EXTRA_EVENTS[action]; return l ? t(l[0], l[1]) : action; };
export const SEVERITY = { INFO: "text-gray-400", WARN: "text-yellow-400", ALERT: "text-red-400" };
export const ATTENTION = {
  LOGIN_LOCKED: ["Many accounts or attempts locked in the last hour: someone may be guessing passwords.", "មានគណនីជាប់សោច្រើនក្នុងមួយម៉ោងចុងក្រោយ៖ អាចមានគេស្មានពាក្យសម្ងាត់។"],
  REAUTH_FAILED: ["Several wrong passwords on confirmations in the last hour.", "ពាក្យសម្ងាត់ខុសជាច្រើនពេលបញ្ជាក់ក្នុងមួយម៉ោងចុងក្រោយ។"],
  DEVICE_AUTH_FAILED: ["Several kiosk signatures refused in the last hour.", "ហត្ថលេខាម៉ាស៊ីនសេវាខ្លួនឯងត្រូវបានបដិសេធច្រើនក្នុងមួយម៉ោងចុងក្រោយ។"],
  LOGIN_BLOCKED_STATUS: ["Many sign-ins refused for suspended or deactivated accounts in the last hour.", "ការចូលជាច្រើនត្រូវបានបដិសេធសម្រាប់គណនីផ្អាក ឬបិទក្នុងមួយម៉ោងចុងក្រោយ។"],
};

// ---- errors of the screen's own request
export function loadError(e, t) {
  if (!e) return "";
  if (e.status === 401) return t("Your session ended. Sign in again.", "សម័យរបស់អ្នកបានផុតកំណត់។ សូមចូលម្ដងទៀត។");
  if (e.status === 403) return t("Only a Superadmin can see this screen.", "មានតែ Superadmin ទេដែលអាចមើលអេក្រង់នេះបាន។");
  if (e.status === 429) return t("Too many refreshes. Wait a moment.", "ផ្ទុកឡើងវិញច្រើនពេក។ សូមរង់ចាំបន្តិច។");
  if (e.status === 503) return t("The server cannot reach its database right now, so it cannot show this screen. Check the database (Neon) and the hosting dashboard (Render).", "ម៉ាស៊ីនមេមិនអាចភ្ជាប់មូលដ្ឋានទិន្នន័យបានឥឡូវនេះ ដូច្នេះមិនអាចបង្ហាញអេក្រង់នេះបានទេ។ សូមពិនិត្យមូលដ្ឋានទិន្នន័យ (Neon) និងផ្ទាំងបញ្ជាម៉ាស៊ីនមេ (Render)។");
  if (!e.status) return t("Could not reach the server. It may be restarting or asleep: wait a minute and refresh.", "មិនអាចទាក់ទងម៉ាស៊ីនមេបានទេ។ វាអាចកំពុងចាប់ផ្ដើមឡើងវិញ ឬដេក៖ សូមរង់ចាំមួយនាទី ហើយផ្ទុកឡើងវិញ។");
  return e.message || t("Something went wrong.", "មានបញ្ហាកើតឡើង។");
}
