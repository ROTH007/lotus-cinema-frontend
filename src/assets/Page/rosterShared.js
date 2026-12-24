// HR-2 roster wording (English and Khmer), week and time helpers, the same overnight arithmetic as the server, and error mapping.
// No component code, so it is testable on its own. The server is the judge: these helpers only keep the form honest and the words right.
import { hrError } from "./hrShared.js";

export const WEEKDAYS = [["Mon", "ច័ន្ទ"], ["Tue", "អង្គារ"], ["Wed", "ពុធ"], ["Thu", "ព្រហ"], ["Fri", "សុក្រ"], ["Sat", "សៅរ៍"], ["Sun", "អាទិត្យ"]];
export const MIN_MINUTES = 60;
export const MAX_MINUTES = 720;

export const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
export const mondayOf = (day) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
export const toMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

// What the server will decide for these two times (end <= start means the next day). { ok, minutes, overnight } or { ok:false, code }
export function planTimes(startTime, endTime) {
  if (!HHMM.test(startTime || "") || !HHMM.test(endTime || "")) return { ok: false, code: "BAD_INPUT" };
  const s = toMin(startTime), e = toMin(endTime);
  const overnight = e <= s;
  const minutes = (overnight ? e + 1440 : e) - s;
  if (minutes < MIN_MINUTES || minutes > MAX_MINUTES) return { ok: false, code: "BAD_LENGTH", minutes };
  return { ok: true, minutes, overnight };
}
export const hoursText = (minutes, t) => {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return m ? t(`${h} h ${m} min`, `${h} ម៉ោង ${m} នាទី`) : t(`${h} h`, `${h} ម៉ោង`);
};
// "09:00-17:00", a night shift "22:00-06:00 +1"
export const timeRange = (s) => `${s.startTime}–${s.endTime}${s.overnight ? " +1" : ""}`;
export const dayLabel = (day, t, withDate = true) => {
  const i = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  return `${t(WEEKDAYS[i][0], WEEKDAYS[i][1])}${withDate ? ` ${day.slice(8)}/${day.slice(5, 7)}` : ""}`;
};

export const ROSTER_NOTES = {
  provisional: ["These limits are provisional planning rules set by the owner for operations. They are not legal advice and not a compliance check; they warn, they never block.",
    "ដែនកំណត់ទាំងនេះគឺជាច្បាប់ធ្វើផែនការបណ្ដោះអាសន្នដែលម្ចាស់កំណត់សម្រាប់ប្រតិបត្តិការ។ វាមិនមែនជាយោបល់ផ្នែកច្បាប់ ឬការត្រួតពិនិត្យការគោរពច្បាប់ទេ៖ វាគ្រាន់តែព្រមាន មិនរារាំងទេ។"],
  overnight: ["A shift that ends at or before its start time ends the next day (a night shift). It belongs to the week and day it starts.", "វេនដែលបញ្ចប់ត្រឹម ឬមុនម៉ោងចាប់ផ្តើម បញ្ចប់នៅថ្ងៃបន្ទាប់ (វេនយប់)។ វាជាកម្មសិទ្ធិរបស់សប្តាហ៍ និងថ្ងៃដែលវាចាប់ផ្តើម។"],
  saveWeek: ["Save week sends every new shift together: if one cannot be saved, none is saved.", "រក្សាទុកសប្តាហ៍ផ្ញើវេនថ្មីទាំងអស់ជាមួយគ្នា៖ បើមួយមិនអាចរក្សាទុកបាន គ្មានអ្វីត្រូវបានរក្សាទុកទេ។"],
  dayOff: ["A day off covers the whole calendar day, including the end of a night shift from the day before.", "ថ្ងៃឈប់សម្រាកគ្របដណ្ដប់ពេញមួយថ្ងៃប្រតិទិន រួមទាំងចុងវេនយប់ពីថ្ងៃមុនផង។"],
  notSet: ["Shifts are not set up on this database yet. The owner runs the HR-2 SQL first.", "វេនការងារមិនទាន់បានរៀបចំលើមូលដ្ឋានទិន្នន័យនេះទេ។ ម្ចាស់ត្រូវដំណើរការ SQL របស់ HR-2 ជាមុន។"],
  futureShifts: ["Confirm to cancel these shifts. They are kept in the history, marked cancelled.", "បញ្ជាក់ដើម្បីបោះបង់វេនទាំងនេះ។ វានៅតែនៅក្នុងប្រវត្តិ ដាក់សម្គាល់ថាបានបោះបង់។"],
  closed: ["This branch is temporarily closed. Shifts can still be planned.", "សាខានេះបិទជាបណ្ដោះអាសន្ន។ នៅតែអាចរៀបចំវេនបាន។"],
};
export const rosterNote = (k, t) => t(ROSTER_NOTES[k][0], ROSTER_NOTES[k][1]);

const SHIFT_MSG = {
  SHIFT_OVERLAP: ["That overlaps another planned shift or day off of this person.", "នេះត្រួតគ្នានឹងវេន ឬថ្ងៃឈប់សម្រាកផ្សេងទៀតរបស់បុគ្គលនេះ។"],
  NOT_ASSIGNED_THERE: ["That person is not assigned to this branch on that day.", "បុគ្គលនេះមិនត្រូវបានចាត់តាំងឱ្យធ្វើការនៅសាខានេះនៅថ្ងៃនោះទេ។"],
  SHIFT_LOCKED: ["That shift has already ended: what happened is recorded in attendance, not in the plan.", "វេននោះបានបញ្ចប់រួចហើយ៖ អ្វីដែលបានកើតឡើងត្រូវកត់ក្នុងវត្តមាន មិនមែនក្នុងផែនការទេ។"],
  STALE: ["Someone changed this shift. Refresh and try again.", "មានអ្នកផ្សេងបានកែវេននេះ។ សូមផ្ទុកឡើងវិញ ហើយព្យាយាមម្តងទៀត។"],
  TOO_FAR: ["Shifts can be planned up to 90 days ahead.", "អាចរៀបចំវេនបានរហូតដល់ ៩០ ថ្ងៃទុកជាមុន។"],
  BAD_LENGTH: ["A shift is 1 to 12 hours long.", "វេនមានរយៈពេល ១ ដល់ ១២ ម៉ោង។"],
  BEFORE_HIRE: ["That is before the hire date.", "នោះគឺមុនថ្ងៃជួល។"],
  ALREADY_CANCELLED: ["This shift was already cancelled.", "វេននេះត្រូវបានបោះបង់រួចហើយ។"],
  SHIFTS_NOT_SET_UP: ROSTER_NOTES.notSet,
  SHIFT_CONFLICT: ["Nothing was saved: some shifts cannot be planned.", "គ្មានអ្វីត្រូវបានរក្សាទុកទេ៖ វេនខ្លះមិនអាចរៀបចំបាន។"],
  HAS_FUTURE_SHIFTS: ["This person still has planned shifts. Confirm to cancel them.", "បុគ្គលនេះនៅមានវេនដែលបានរៀបចំ។ សូមបញ្ជាក់ដើម្បីបោះបង់វា។"],
  ALREADY_ENDED: ["This employment has ended and can no longer be changed.", "ការងារនេះបានបញ្ចប់ ហើយមិនអាចកែបានទៀតទេ។"],
};
// the server's answer in plain words; falls back to the HR messages, then to a generic one
export function shiftError(e, t) {
  if (e && e.code && SHIFT_MSG[e.code]) return t(SHIFT_MSG[e.code][0], SHIFT_MSG[e.code][1]);
  return hrError(e, t);
}
export const shiftErrorCodes = () => Object.keys(SHIFT_MSG);

const WARN = {
  REST_UNDER_8H: ["Under 8 h rest", "សម្រាកក្រោម ៨ ម៉ោង", "Less than 8 hours between two shifts."],
  OVER_48H_WEEK: ["Over 48 h this week", "លើស ៤៨ ម៉ោងសប្តាហ៍នេះ", "More than 48 planned hours this week."],
  NO_REST_DAY: ["No rest day", "គ្មានថ្ងៃសម្រាក", "Works every day of this week."],
  EMPLOYEE_ON_LEAVE: ["On leave", "ឈប់សម្រាក", "This person is marked on leave."],
  BRANCH_CLOSED: ["Branch closed", "សាខាបិទ", "The branch is temporarily closed."],
  NOT_ASSIGNED_ON_DATE: ["Not assigned", "មិនទាន់ចាត់តាំង", "This person is not assigned to this branch on that day any more."],
};
const WARN_KM = {
  REST_UNDER_8H: "មានតិចជាង ៨ ម៉ោងរវាងវេនពីរ។", OVER_48H_WEEK: "មានលើស ៤៨ ម៉ោងដែលបានរៀបចំក្នុងសប្តាហ៍នេះ។", NO_REST_DAY: "ធ្វើការរាល់ថ្ងៃក្នុងសប្តាហ៍នេះ។",
  EMPLOYEE_ON_LEAVE: "បុគ្គលនេះត្រូវបានកំណត់ថាឈប់សម្រាក។", BRANCH_CLOSED: "សាខាបិទជាបណ្ដោះអាសន្ន។", NOT_ASSIGNED_ON_DATE: "បុគ្គលនេះមិនត្រូវបានចាត់តាំងនៅសាខានេះនៅថ្ងៃនោះទៀតទេ។",
};
export const rosterWarningShort = (w, t) => (WARN[w.code] ? t(WARN[w.code][0], WARN[w.code][1]) : w.code);
export const rosterWarningText = (w, t) => (WARN[w.code] ? t(WARN[w.code][2], WARN_KM[w.code]) : w.code);
export const rosterWarningCodes = () => Object.keys(WARN);

// reasons a copy skipped a shift (the server's code -> words)
export const SKIP_TEXT = {
  SHIFT_OVERLAP: ["already has a shift or day off then", "មានវេន ឬថ្ងៃឈប់សម្រាកនៅពេលនោះរួចហើយ"], NOT_ASSIGNED_THERE: ["not assigned to this branch that day", "មិនបានចាត់តាំងនៅសាខានេះថ្ងៃនោះ"],
  ALREADY_ENDED: ["employment ended", "ការងារបានបញ្ចប់"], SHIFT_LOCKED: ["that day has already passed", "ថ្ងៃនោះបានកន្លងផុតហើយ"], TOO_FAR: ["more than 90 days ahead", "លើសពី ៩០ ថ្ងៃទុកជាមុន"],
  BEFORE_HIRE: ["before the hire date", "មុនថ្ងៃជួល"],
};
export const skipText = (code, t) => (SKIP_TEXT[code] ? t(SKIP_TEXT[code][0], SKIP_TEXT[code][1]) : code);
