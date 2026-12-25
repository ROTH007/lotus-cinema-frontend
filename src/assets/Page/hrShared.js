// HR portal wording (English and Khmer), error mapping and small helpers. No component code, so it is testable on its own.
import { loadError } from "./systemStatusShared.js";

export const DEPARTMENTS = {
  FRONT_OF_HOUSE: ["Front of house", "ផ្នែកមុខ"], CONCESSIONS: ["Concessions", "ម្ហូបអាហារ"], PROJECTION: ["Projection", "ការបញ្ចាំង"],
  CLEANING: ["Cleaning", "អនាម័យ"], SECURITY: ["Security", "សន្តិសុខ"], MANAGEMENT: ["Management", "ការគ្រប់គ្រង"], HEAD_OFFICE: ["Head office", "ការិយាល័យកណ្ដាល"],
};
export const TYPES = { FULL_TIME: ["Full time", "ពេញម៉ោង"], PART_TIME: ["Part time", "ក្រៅម៉ោង"], CONTRACT: ["Contract", "កិច្ចសន្យា"] };
export const STATUS = {
  ACTIVE: { en: "Active", km: "កំពុងធ្វើការ", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  ON_LEAVE: { en: "On leave", km: "ឈប់សម្រាក", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  ENDED: { en: "Ended", km: "បានបញ្ចប់", cls: "bg-gray-700/50 text-gray-300 border-gray-600/40" },
};
export const ACCOUNT_ROLE = {
  MANAGER: ["Manager", "អ្នកគ្រប់គ្រង"], TICKET_STAFF: ["Ticket staff", "បុគ្គលិកលក់សំបុត្រ"], POS_STAFF: ["POS staff (till)", "បុគ្គលិកម៉ាស៊ីនលក់"], HR: ["HR officer", "មន្ត្រីធនធានមនុស្ស"], SUPERADMIN: ["Superadmin", "សុបើរអេដមីន"],
};
export const ACCOUNT_STATUS = { ACTIVE: ["Active", "សកម្ម"], SUSPENDED: ["Suspended", "ផ្អាក"], DEACTIVATED: ["Deactivated", "បានបិទ"] };

export const label = (map, key, t) => (map[key] ? t(map[key][0], map[key][1]) : key);
export const statusLabel = (s, t) => (STATUS[s] ? t(STATUS[s].en, STATUS[s].km) : s);
// the branch name in the reader's language; null = head office
export const branchName = (b, t, isKhmer) => (b ? (isKhmer && b.nameKm ? b.nameKm : b.name) : t("Head office", "ការិយាល័យកណ្ដាល"));
export const displayName = (e, isKhmer) => (isKhmer && e.fullNameKm ? e.fullNameKm : e.fullName);

// what each warning says; `branches` is the list from /api/hr/meta (cinemaId -> name)
export function warningText(w, t, isKhmer, branches = []) {
  const nameOf = (id) => (id == null ? t("Head office", "ការិយាល័យកណ្ដាល") : branchName(branches.find((b) => b.cinemaId === id) || { name: `#${id}` }, t, isKhmer));
  switch (w.code) {
    case "ACCOUNT_STILL_ACTIVE": return t("Employment has ended but the sign-in account is still active. A Superadmin should deactivate it in Manager Access.", "ការងារបានបញ្ចប់ ប៉ុន្តែគណនីចូលប្រើនៅតែសកម្ម។ Superadmin គួរបិទវាក្នុង សិទ្ធិអ្នកគ្រប់គ្រង។");
    case "ACCOUNT_NOT_ACTIVE": return t(`The linked account is ${(ACCOUNT_STATUS[w.accountStatus] || [String(w.accountStatus).toLowerCase()])[0].toLowerCase()}, but the employee is still working.`, `គណនីដែលភ្ជាប់ត្រូវបាន${(ACCOUNT_STATUS[w.accountStatus] || ["", String(w.accountStatus)])[1]} ប៉ុន្តែនិយោជិតនៅតែធ្វើការ។`);
    case "ACCOUNT_BRANCH_DIFFERS": return t(`The assignment (${nameOf(w.assignmentCinemaId)}) differs from the linked account's cinema (${nameOf(w.accountCinemaId)}). The sign-in keeps the account's cinema; change it in Manager Access if needed.`, `ការចាត់តាំង (${nameOf(w.assignmentCinemaId)}) ខុសពីរោងភាពយន្តរបស់គណនីដែលភ្ជាប់ (${nameOf(w.accountCinemaId)})។ ការចូលប្រើនៅតែតាមរោងភាពយន្តរបស់គណនី សូមកែក្នុង សិទ្ធិអ្នកគ្រប់គ្រង បើចាំបាច់។`);
    default: return w.code;
  }
}
export const warningShort = (w, t) => ({
  ACCOUNT_STILL_ACTIVE: t("Account still active", "គណនីនៅសកម្ម"), ACCOUNT_NOT_ACTIVE: t("Account not active", "គណនីមិនសកម្ម"), ACCOUNT_BRANCH_DIFFERS: t("Account branch differs", "សាខាគណនីខុសគ្នា"),
}[w.code] || w.code);

export const NOTES = {
  linking: ["Linking only connects this record to a sign-in account. It never changes the account's role, cinema, status or password: that stays in Manager Access.",
    "ការភ្ជាប់គ្រាន់តែតភ្ជាប់កំណត់ត្រានេះទៅគណនីចូលប្រើ។ វាមិនផ្លាស់ប្ដូរតួនាទី រោងភាពយន្ត ស្ថានភាព ឬពាក្យសម្ងាត់របស់គណនីទេ៖ នោះនៅក្នុង សិទ្ធិអ្នកគ្រប់គ្រង។"],
  history: ["Branch history is never edited or deleted. A wrong entry made today can be corrected: the wrong one is kept, marked as corrected, and replaced.",
    "ប្រវត្តិសាខាមិនត្រូវបានកែ ឬលុបទេ។ ការបញ្ចូលខុសថ្ងៃនេះអាចកែបាន៖ ការខុសត្រូវបានរក្សាទុក ដាក់សម្គាល់ថាបានកែ ហើយជំនួសដោយថ្មី។"],
  private: ["Phone numbers and emergency contacts are visible to HR and Superadmin only. They are never written into the history.",
    "លេខទូរស័ព្ទ និងអ្នកទំនាក់ទំនងបន្ទាន់ មានតែ HR និង Superadmin ទេដែលមើលឃើញ។ វាមិនត្រូវបានកត់ក្នុងប្រវត្តិទេ។"],
  roster: ["You see the name, position and status of staff at your cinema. Personal details are kept by HR.",
    "អ្នកឃើញឈ្មោះ មុខតំណែង និងស្ថានភាពបុគ្គលិកនៅរោងភាពយន្តរបស់អ្នក។ ព័ត៌មានផ្ទាល់ខ្លួនរក្សាដោយ HR។"],
  endFinal: ["Ending employment is final. A rehire is a new record. The assignment closes on the end date.",
    "ការបញ្ចប់ការងារគឺចុងក្រោយ។ ការជួលឡើងវិញគឺជាកំណត់ត្រាថ្មី។ ការចាត់តាំងបិទនៅថ្ងៃបញ្ចប់។"],
  notSet: ["HR is not set up on this database yet. The owner runs the HR SQL first.", "HR មិនទាន់បានរៀបចំលើមូលដ្ឋានទិន្នន័យនេះទេ។ ម្ចាស់ត្រូវដំណើរការ SQL របស់ HR ជាមុន។"],
};
export const note = (k, t) => t(NOTES[k][0], NOTES[k][1]);

const MSG = {
  NOT_FOUND: ["This employee was not found.", "រកមិនឃើញនិយោជិតនេះទេ។"],
  SELF_RECORD: ["You cannot change the record linked to your own account. Ask a Superadmin.", "អ្នកមិនអាចកែកំណត់ត្រាដែលភ្ជាប់នឹងគណនីរបស់អ្នកបានទេ។ សូមសុំ Superadmin។"],
  ACCOUNT_NOT_LINKABLE: ["That account cannot be linked (a customer or deactivated account).", "គណនីនោះមិនអាចភ្ជាប់បានទេ (អតិថិជន ឬគណនីដែលបានបិទ)។"],
  ACCOUNT_ALREADY_LINKED: ["That account is already linked to another employee.", "គណនីនោះបានភ្ជាប់ទៅនិយោជិតម្នាក់ទៀតរួចហើយ។"],
  ACCOUNT_NEEDS_SUPERADMIN: ["Only a Superadmin can link or unlink an HR or Superadmin account.", "មានតែ Superadmin ទេដែលអាចភ្ជាប់ ឬផ្ដាច់គណនី HR ឬ Superadmin។"],
  ACCOUNT_NOT_FOUND: ["That account was not found.", "រកមិនឃើញគណនីនោះទេ។"],
  EMPLOYEE_ALREADY_LINKED: ["This employee already has an account. Unlink it first.", "និយោជិតនេះមានគណនីរួចហើយ។ សូមផ្ដាច់វាជាមុន។"],
  NOT_LINKED: ["This employee has no linked account.", "និយោជិតនេះគ្មានគណនីភ្ជាប់ទេ។"],
  ALREADY_ENDED: ["This employment has ended and can no longer be changed.", "ការងារនេះបានបញ្ចប់ ហើយមិនអាចកែបានទៀតទេ។"],
  SAME_DAY_TRANSFER: ["The current assignment started that day. To fix a wrong branch use \"Correct current assignment\"; otherwise choose a later date.", "ការចាត់តាំងបច្ចុប្បន្នចាប់ផ្តើមនៅថ្ងៃនោះ។ ដើម្បីកែសាខាខុស សូមប្រើ «កែការចាត់តាំងបច្ចុប្បន្ន» បើមិនដូច្នោះទេ សូមជ្រើសថ្ងៃក្រោយ។"],
  SAME_BRANCH: ["That is the branch already recorded.", "នោះគឺជាសាខាដែលបានកត់ត្រារួចហើយ។"],
  CORRECTION_WINDOW: ["HR can correct an assignment only on the day it was entered. Use a transfer, or ask a Superadmin.", "HR អាចកែការចាត់តាំងបានតែនៅថ្ងៃដែលបានបញ្ចូលប៉ុណ្ណោះ។ សូមប្រើការផ្ទេរ ឬសុំ Superadmin។"],
  BRANCH_NOT_FOUND: ["Choose an existing branch, or head office.", "សូមជ្រើសសាខាដែលមាន ឬការិយាល័យកណ្ដាល។"],
  NO_CURRENT_ASSIGNMENT: ["This employee has no current assignment.", "និយោជិតនេះគ្មានការចាត់តាំងបច្ចុប្បន្នទេ។"],
  CONFLICT: ["Someone else changed this at the same time. Refresh and try again.", "មានអ្នកផ្សេងបានកែក្នុងពេលតែមួយ។ សូមផ្ទុកឡើងវិញ ហើយព្យាយាមម្តងទៀត។"],
  HR_RULE: ["The HR rules do not allow this change.", "ច្បាប់ HR មិនអនុញ្ញាតការផ្លាស់ប្ដូរនេះទេ។"],
  HR_NOT_SET_UP: NOTES.notSet,
  OPEN_ATTENDANCE: ["This person is still checked in. Check them out (or correct the record) before ending the employment.", "បុគ្គលនេះនៅតែបានចូលនៅឡើយ។ សូមឱ្យគេចេញ (ឬកែកំណត់ត្រា) មុនបញ្ចប់ការងារ។"],
  HAS_ATTENDANCE: ["Someone has already checked in to this shift. Correct the attendance instead of changing the plan.", "មានអ្នកបានចូលក្នុងវេននេះរួចហើយ។ សូមកែវត្តមានជំនួសឱ្យការកែផែនការ។"],
  OUT_OF_SCOPE: ["That is outside your cinema.", "នោះនៅក្រៅរោងភាពយន្តរបស់អ្នក។"],
  CARD_EXISTS: ["This person already has a card. Reissue it to replace it.", "បុគ្គលនេះមានប័ណ្ណរួចហើយ។ សូមចេញប័ណ្ណថ្មីជំនួស។"],
  NO_CARD: ["This person has no active card.", "បុគ្គលនេះមិនមានប័ណ្ណដែលកំពុងប្រើទេ។"],
  PHOTO_REQUIRED: ["Add the employee's photo first: the card shows it.", "សូមបន្ថែមរូបថតនិយោជិតជាមុនសិន ព្រោះប័ណ្ណបង្ហាញរូបថត។"],
  CARD_NOT_CONFIGURED: ["Employee cards are not configured on this server yet. Ask the system owner.", "ប័ណ្ណនិយោជិតមិនទាន់បានរៀបចំលើម៉ាស៊ីនមេនេះទេ។ សូមទាក់ទងម្ចាស់ប្រព័ន្ធ។"],
  CARDS_NOT_SET_UP: ["Employee cards are not set up on this database yet. The owner runs the HR-4a SQL first.", "ប័ណ្ណនិយោជិតមិនទាន់បានរៀបចំលើមូលដ្ឋានទិន្នន័យនេះទេ។ ម្ចាស់ត្រូវដំណើរការ SQL HR-4a ជាមុន។"],
  BAD_IMAGE: ["That file is not a usable picture. Use a normal JPG, PNG or WebP photo.", "ឯកសារនោះមិនមែនជារូបភាពដែលប្រើបានទេ។ សូមប្រើរូបថត JPG, PNG ឬ WebP ធម្មតា។"],
  BAD_IMAGE_TYPE: ["Only JPG, PNG or WebP photos are allowed (not animated).", "អនុញ្ញាតតែរូបថត JPG, PNG ឬ WebP ប៉ុណ្ណោះ (មិនមែនរូបមានចលនា)។"],
  IMAGE_TOO_SMALL: ["The photo is too small. Use a clearer one (at least 200 pixels on each side).", "រូបថតតូចពេក។ សូមប្រើរូបថតច្បាស់ជាងនេះ (យ៉ាងតិច ២០០ ភីកសែលនៅមួយជ្រុង)។"],
  IMAGE_TOO_LARGE: ["The photo file is too large. Choose a smaller picture.", "ឯកសាររូបថតធំពេក។ សូមជ្រើសរូបភាពតូចជាងនេះ។"],
  NO_IMAGE: ["No picture was received.", "មិនទទួលបានរូបភាពទេ។"],
  NO_PHOTO: ["This person has no photo yet.", "បុគ្គលនេះមិនទាន់មានរូបថតទេ។"],
  USE_END: ["Use \"End employment\" to end an employment.", "សូមប្រើ «បញ្ចប់ការងារ» ដើម្បីបញ្ចប់ការងារ។"],
};
// what the person is told when a call failed; BAD_INPUT carries the server's own sentence
export function hrError(e, t) {
  if (e && e.code && MSG[e.code]) return t(MSG[e.code][0], MSG[e.code][1]);
  if (e && e.code === "BAD_INPUT" && e.message) return e.message;
  return loadError(e, t);
}

export const PAGE_SIZE = 25;
export const pages = (total) => Math.max(1, Math.ceil((Number(total) || 0) / PAGE_SIZE));
// a form value for the branch select: "head" = head office, otherwise the cinema id
export const branchValue = (v) => (v === "head" ? null : Number(v));
// History: the audit action as a sentence in the reader's language (anything unknown falls back to the plain action name)
export const EVENT_LABELS = {
  HR_EMPLOYEE_CREATED: ["Employee created", "បានបង្កើតបុគ្គលិក"],
  HR_EMPLOYEE_UPDATED: ["Employee updated", "បានកែព័ត៌មានបុគ្គលិក"],
  HR_EMPLOYEE_STATUS_CHANGED: ["Status changed", "បានប្ដូរស្ថានភាព"],
  HR_EMPLOYEE_ENDED: ["Employment ended", "ការងារបានបញ្ចប់"],
  HR_TRANSFERRED: ["Transferred", "បានផ្ទេរសាខា"],
  HR_ASSIGNMENT_CORRECTED: ["Assignment corrected", "បានកែការចាត់តាំង"],
  HR_ACCOUNT_LINKED: ["Account linked", "បានភ្ជាប់គណនី"],
  HR_ACCOUNT_UNLINKED: ["Account unlinked", "បានផ្ដាច់គណនី"],
  HR_PRIVATE_VIEWED: ["Private details viewed", "បានមើលព័ត៌មានឯកជន"],
  HR_PHOTO_SET: ["Photo set", "បានកំណត់រូបថត"],
  HR_CARD_ISSUED: ["Card issued", "បានចេញប័ណ្ណ"],
  HR_CARD_PRINTED: ["Card printed", "បានបោះពុម្ពប័ណ្ណ"],
  HR_CARD_REISSUED: ["Card reissued", "បានចេញប័ណ្ណថ្មី"],
  HR_CARD_REVOKED: ["Card revoked", "បានដកហូតប័ណ្ណ"],
  HR_CARD_SCAN_DENIED: ["Card that is not valid was scanned", "បានស្កេនប័ណ្ណដែលមិនត្រឹមត្រូវ"],
  HR_SHIFTS_CREATED: ["Shifts created", "បានបង្កើតវេន"],
  HR_SHIFT_CREATED: ["Shift created", "បានបង្កើតវេន"],
  HR_SHIFT_UPDATED: ["Shift changed", "បានកែវេន"],
  HR_SHIFTS_CANCELLED: ["Shifts cancelled", "បានលុបចោលវេន"],
  HR_SHIFT_CANCELLED: ["Shift cancelled", "បានលុបចោលវេន"],
  HR_ROSTER_COPIED: ["Roster copied", "បានចម្លងកាលវិភាគ"],
  HR_ATTENDANCE_CHECKED_IN: ["Checked in", "បានចូលធ្វើការ"],
  HR_ATTENDANCE_CHECKED_OUT: ["Checked out", "បានចេញពីការងារ"],
  HR_ATTENDANCE_CORRECTED: ["Attendance corrected", "បានកែវត្តមាន"],
  HR_ATTENDANCE_VOIDED: ["Attendance voided", "បានលុបវត្តមាន"],
  HR_ATTENDANCE_EXCUSED: ["Absence excused", "បានអនុញ្ញាតអវត្តមាន"],
};
export const eventLabel = (action, t) => { const l = EVENT_LABELS[action]; return l ? t(l[0], l[1]) : String(action).replace(/^HR_/, "").replace(/_/g, " ").toLowerCase(); };
// the one branch-history reason the server writes itself; the rest is typed by a person and shown as typed
export const reasonLabel = (reason, t) => (reason === "Hired" ? t("Hired", "បានជួលចូលធ្វើការ") : reason);
