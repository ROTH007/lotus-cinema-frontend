// HR-3 attendance wording (English and Khmer), clock text, the same arithmetic as the server for correction forms, and error mapping.
// No component code, so it is testable on its own. The server is the judge: these helpers only keep the form honest and the words right.
import { shiftError } from "./rosterShared.js";

// state -> [English, Khmer, tone classes]
export const STATE = {
  SCHEDULED: ["Scheduled", "បានកំណត់ពេល", "border-white/15 bg-white/5 text-gray-300"],
  NOT_ARRIVED: ["Not arrived", "មិនទាន់មកដល់", "border-amber-500/60 bg-amber-500/15 text-amber-200"],
  PRESENT: ["Present", "មានវត្តមាន", "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"],
  LATE: ["Late", "យឺត", "border-yellow-500/50 bg-yellow-500/10 text-yellow-200"],
  INCOMPLETE: ["Incomplete", "មិនពេញលេញ", "border-orange-500/60 bg-orange-500/15 text-orange-200"],
  ABSENT: ["Absent", "អវត្តមាន", "border-red-500/60 bg-red-500/15 text-red-200"],
  EXCUSED: ["Excused", "មានច្បាប់", "border-sky-500/40 bg-sky-500/10 text-sky-200"],
};
export const STATE_ORDER = ["INCOMPLETE", "NOT_ARRIVED", "LATE", "PRESENT", "SCHEDULED", "ABSENT", "EXCUSED"]; // what needs a person first
export const stateLabel = (s, t) => (STATE[s] ? t(STATE[s][0], STATE[s][1]) : s);
export const stateTone = (s) => (STATE[s] ? STATE[s][2] : "");
export const stateRank = (s) => { const i = STATE_ORDER.indexOf(s); return i < 0 ? 99 : i; };

const FLAG = {
  EARLY_LEAVE: ["Left early", "ចេញមុន", "Checked out more than 15 minutes before the shift ended."],
  OVER_PLAN: ["Over plan", "លើសផែនការ", "Worked more than an hour beyond the planned shift."],
  OVER_12H: ["Over 12 h", "លើស ១២ ម៉ោង", "Worked more than 12 hours."],
  ON_LEAVE_BUT_WORKED: ["Marked on leave", "កំណត់ថាឈប់សម្រាក", "This person is marked on leave but has a check-in."],
};
const FLAG_KM = {
  EARLY_LEAVE: "បានចេញមុនម៉ោង ១៥ នាទីឬច្រើនជាងនេះ មុនវេនបញ្ចប់។", OVER_PLAN: "បានធ្វើការលើសវេនដែលបានរៀបចំជាងមួយម៉ោង។",
  OVER_12H: "បានធ្វើការលើសពី ១២ ម៉ោង។", ON_LEAVE_BUT_WORKED: "បុគ្គលនេះត្រូវបានកំណត់ថាឈប់សម្រាក ប៉ុន្តែមានការចូលធ្វើការ។",
};
export const flagShort = (f, t) => (FLAG[f] ? t(FLAG[f][0], FLAG[f][1]) : f);
export const flagText = (f, t) => (FLAG[f] ? t(FLAG[f][2], FLAG_KM[f]) : f);
export const flagCodes = () => Object.keys(FLAG);

export const ATT_NOTES = {
  provisional: ["These thresholds (late after 10 minutes, check-in opens 1 hour before, a manager corrects within 3 days) are provisional operational rules set by the owner. They are not legal advice and not payroll.",
    "កម្រិតទាំងនេះ (យឺតក្រោយ ១០ នាទី ការចូលបើកមុន ១ ម៉ោង អ្នកគ្រប់គ្រងកែបានក្នុង ៣ ថ្ងៃ) គឺជាច្បាប់ប្រតិបត្តិការបណ្ដោះអាសន្នដែលម្ចាស់កំណត់។ វាមិនមែនជាយោបល់ផ្នែកច្បាប់ ឬប្រាក់បៀវត្សរ៍ទេ។"],
  serverTime: ["The time of a check-in or check-out is taken from the server clock, not from this screen.", "ម៉ោងចូល និងម៉ោងចេញត្រូវបានយកពីនាឡិកាម៉ាស៊ីនមេ មិនមែនពីអេក្រង់នេះទេ។"],
  ended: ["This shift has ended, so a live check-in is not recorded. Record what happened as a correction, with a reason.", "វេននេះបានបញ្ចប់ហើយ ដូច្នេះការចូលផ្ទាល់មិនត្រូវបានកត់ត្រាទេ។ សូមកត់ត្រាអ្វីដែលបានកើតឡើងជាការកែតម្រូវ ជាមួយមូលហេតុ។"],
  early: ["Check-in opens 1 hour before the shift starts.", "ការចូលបើកមុនវេនចាប់ផ្តើម ១ ម៉ោង។"],
  hours: ["Hours are the real time between check-in and check-out, compared with the shift as planned. An incomplete record counts no hours until it is corrected.", "ម៉ោងគឺជាពេលវេលាពិតរវាងការចូល និងការចេញ ប្រៀបធៀបនឹងវេនដែលបានរៀបចំ។ កំណត់ត្រាមិនពេញលេញមិនរាប់ម៉ោងទេ រហូតដល់ត្រូវបានកែតម្រូវ។"],
  notSet: ["Attendance is not set up on this database yet. The owner runs the HR-3 SQL first.", "វត្តមានមិនទាន់បានរៀបចំលើមូលដ្ឋានទិន្នន័យនេះទេ។ ម្ចាស់ត្រូវដំណើរការ SQL របស់ HR-3 ជាមុន។"],
  correctInfo: ["Every correction is kept with who made it, when, and why. The old times stay in the history.", "រាល់ការកែតម្រូវត្រូវបានរក្សាទុកជាមួយអ្នកធ្វើ ពេលណា និងមូលហេតុ។ ម៉ោងចាស់នៅក្នុងប្រវត្តិ។"],
};
export const attNote = (k, t) => t(ATT_NOTES[k][0], ATT_NOTES[k][1]);

const ATT_MSG = {
  TOO_EARLY: ATT_NOTES.early,
  SHIFT_ENDED: ATT_NOTES.ended,
  ALREADY_CHECKED_IN: ["This person has already checked in for this shift.", "បុគ្គលនេះបានចូលសម្រាប់វេននេះរួចហើយ។"],
  ALREADY_CHECKED_OUT: ["This person has already checked out.", "បុគ្គលនេះបានចេញរួចហើយ។"],
  NOT_CHECKED_IN: ["This person has not checked in for this shift.", "បុគ្គលនេះមិនទាន់បានចូលសម្រាប់វេននេះទេ។"],
  TOO_SOON: ["Wait a minute: check-out must be after check-in.", "សូមរង់ចាំមួយនាទី៖ ការចេញត្រូវតែនៅក្រោយការចូល។"],
  CHECKOUT_CLOSED: ["The check-out window closed 2 hours after the shift ended. Correct the record with the real times and a reason.", "ពេលចេញបានបិទ ២ ម៉ោងក្រោយវេនបញ្ចប់។ សូមកែកំណត់ត្រាជាមួយម៉ោងពិត និងមូលហេតុ។"],
  PREVIOUS_OPEN: ["An earlier record of this person is still open. Check them out (or correct it) first.", "កំណត់ត្រាមុននៃបុគ្គលនេះនៅបើកនៅឡើយ។ សូមឱ្យគេចេញ (ឬកែវា) ជាមុន។"],
  ATTENDANCE_OVERLAP: ["That overlaps another attendance record of this person.", "នោះត្រួតគ្នានឹងកំណត់ត្រាវត្តមានផ្សេងទៀតរបស់បុគ្គលនេះ។"],
  EXCUSED_SHIFT: ["This shift is marked as an excused absence. Void the excuse first.", "វេននេះត្រូវបានកំណត់ថាអវត្តមានមានច្បាប់។ សូមលុបចោលច្បាប់នោះជាមុន។"],
  CORRECTION_WINDOW: ["A branch manager can change records of shifts that ended in the last 3 days. Ask HR.", "អ្នកគ្រប់គ្រងសាខាអាចកែកំណត់ត្រានៃវេនដែលបានបញ្ចប់ក្នុង ៣ ថ្ងៃចុងក្រោយ។ សូមសួរ HR។"],
  STALE: ["Someone changed this record. Refresh and try again.", "មានអ្នកផ្សេងបានកែកំណត់ត្រានេះ។ សូមផ្ទុកឡើងវិញ ហើយព្យាយាមម្តងទៀត។"],
  IN_FUTURE: ["A time in the future cannot be recorded.", "មិនអាចកត់ត្រាម៉ោងនាពេលអនាគតបានទេ។"],
  OUT_OF_RANGE: ["These times are too far from the shift (from 6 hours before the start to 12 hours after the end).", "ម៉ោងទាំងនេះឆ្ងាយពីវេនពេក (ពី ៦ ម៉ោងមុនចាប់ផ្តើម ដល់ ១២ ម៉ោងក្រោយបញ្ចប់)។"],
  BAD_ORDER: ["Check-out must be after check-in.", "ការចេញត្រូវតែនៅក្រោយការចូល។"],
  TOO_LONG: ["A single record is at most 16 hours.", "កំណត់ត្រាមួយមានយ៉ាងច្រើន ១៦ ម៉ោង។"],
  NOTHING_TO_CHANGE: ["These are the times already recorded.", "ទាំងនេះគឺជាម៉ោងដែលបានកត់ត្រារួចហើយ។"],
  ALREADY_VOIDED: ["This record was already voided.", "កំណត់ត្រានេះត្រូវបានលុបចោលរួចហើយ។"],
  ATTENDANCE_NOT_SET_UP: ATT_NOTES.notSet,
  NOT_WORK_SHIFT: ["A day off has no attendance.", "ថ្ងៃឈប់សម្រាកមិនមានវត្តមានទេ។"],
  SHIFT_CANCELLED: ["This shift was cancelled.", "វេននេះត្រូវបានបោះបង់។"],
  ALREADY_ENDED: ["This employment has ended and can no longer be changed.", "ការងារនេះបានបញ្ចប់ ហើយមិនអាចកែបានទៀតទេ។"],
  CONFLICT: ["Someone else changed this at the same time. Refresh and try again.", "មានអ្នកផ្សេងបានកែក្នុងពេលតែមួយ។ សូមផ្ទុកឡើងវិញ ហើយព្យាយាមម្តងទៀត។"],
  NOT_FOUND: ["That shift or record was not found.", "រកមិនឃើញវេន ឬកំណត់ត្រានោះទេ។"],
};
export const attErrorCodes = () => Object.keys(ATT_MSG);
// the server's answer in plain words; falls back to the roster and HR messages
export function attError(e, t) {
  if (e && e.code && ATT_MSG[e.code]) return t(ATT_MSG[e.code][0], ATT_MSG[e.code][1]);
  if (e && e.code === "BAD_INPUT" && e.message) return e.message;
  return shiftError(e, t); // roster messages, then the HR messages, then a generic one
}

// "09:05", or "06:10 +1" when the time is on another day than the shift's start day (a night shift's check-out)
export const clockText = (stamp, startDate) => (stamp ? `${stamp.slice(11, 16)}${stamp.slice(0, 10) > startDate ? " +1" : ""}` : "—");
export const minutesText = (m, t) => { if (m === null || m === undefined) return "—"; const h = Math.floor(Math.abs(m) / 60), r = Math.abs(m) % 60; return r ? t(`${h} h ${r} min`, `${h} ម៉ោង ${r} នាទី`) : t(`${h} h`, `${h} ម៉ោង`); };
export const varianceText = (m, t) => { if (m === null || m === undefined) return ""; if (m === 0) return t("on plan", "តាមផែនការ"); return `${m > 0 ? "+" : "−"}${Math.abs(m)} ${t("min", "នាទី")}`; };
export const toneOfVariance = (m) => (m === null || m === undefined || m === 0 ? "text-gray-400" : m > 0 ? "text-emerald-300" : "text-amber-300");

const abs = (s) => Math.round(Date.parse(`${s}:00Z`) / 60000);
const STAMP = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;
// What the server will decide about the two times of a correction ('YYYY-MM-DDTHH:MM', the value of a datetime-local input). Returns a server code or null.
export function checkTimes(clockIn, clockOut, now) {
  if (!STAMP.test(clockIn || "")) return "BAD_INPUT";
  const hasOut = !!clockOut;
  if (hasOut && !STAMP.test(clockOut)) return "BAD_INPUT";
  if (now && (abs(clockIn) > abs(now) || (hasOut && abs(clockOut) > abs(now)))) return "IN_FUTURE";
  if (hasOut && abs(clockOut) <= abs(clockIn)) return "BAD_ORDER";
  if (hasOut && abs(clockOut) - abs(clockIn) > 960) return "TOO_LONG";
  return null;
}
// The correction form starts from what is recorded, else from the shift as planned.
export function defaultTimes(item) {
  const a = item.attendance;
  return { clockIn: a && a.clockIn ? a.clockIn : `${item.date}T${item.startTime}`, clockOut: a && a.clockOut ? a.clockOut : (a ? "" : `${item.endDate}T${item.endTime}`) };
}
export const REASON_MIN = 10;
