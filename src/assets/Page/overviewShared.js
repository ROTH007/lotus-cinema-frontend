// HR-5a Overview and the Live "Staff on duty" card: the pure parts (wording in English and Khmer, branch rows, what needs attention) so they can be tested without a browser.
// Rule for the screens: a part the server could not read is `null` and is shown as "not available", never as 0; a real zero is shown as 0.

export const n = (v) => (v === null || v === undefined ? "—" : v); // a dash for "could not be read"; 0 stays 0

export const NOTES = {
  onDuty: ["On duty = checked in and not yet checked out, counted from the attendance records, not from the roster. Each person is counted once; a night shift that began yesterday counts once.", "កំពុងធ្វើការ = បានចូល ហើយមិនទាន់ចេញ រាប់ពីកំណត់ត្រាវត្តមាន មិនមែនពីកាលវិភាគទេ។ មនុស្សម្នាក់រាប់តែមួយដង ហើយវេនយប់ដែលចាប់ផ្ដើមម្សិលមិញរាប់តែមួយដង។"],
  incomplete: ["Incomplete = still checked in more than 2 hours after the shift ended. These records need a correction and are not counted as on duty.", "មិនពេញលេញ = នៅតែបានចូល ហើយលើសពី ២ ម៉ោងបន្ទាប់ពីវេនចប់។ កំណត់ត្រាទាំងនេះត្រូវកែ ហើយមិនរាប់ជាកំពុងធ្វើការទេ។"],
  attendance: ["Shifts by what happened. A night shift is counted on the day it starts. Worked hours count only shifts with a complete record; the difference compares like with like.", "វេនតាមអ្វីដែលបានកើតឡើង។ វេនយប់រាប់ក្នុងថ្ងៃដែលវាចាប់ផ្ដើម។ ម៉ោងធ្វើការរាប់តែវេនដែលមានកំណត់ត្រាពេញលេញ ហើយភាពខុសគ្នាប្រៀបធៀបដូចគ្នា។"],
  workforce: ["Current staff = active and on leave. Ended employees are not counted. Head office staff are listed apart.", "បុគ្គលិកបច្ចុប្បន្ន = កំពុងធ្វើការ និងឈប់សម្រាក។ អ្នកដែលបានបញ្ចប់មិនរាប់ទេ។ បុគ្គលិកការិយាល័យកណ្ដាលបង្ហាញដោយឡែក។"],
  figures: ["Counts only. Names, phone numbers and photos are not shown here.", "ចំនួនប៉ុណ្ណោះ។ ឈ្មោះ លេខទូរស័ព្ទ និងរូបថតមិនបង្ហាញនៅទីនេះទេ។"],
  scanner: ["Cards scanned today at the staff scanner. Who was scanned is never shown here.", "ប័ណ្ណដែលបានស្កេនថ្ងៃនេះនៅម៉ាស៊ីនស្កេនបុគ្គលិក។ អ្នកដែលត្រូវបានស្កេនមិនបង្ហាញនៅទីនេះទេ។"],
  partial: ["Some figures here could not be read right now. They are shown as \"not available\", not as zero.", "តួលេខខ្លះមិនអាចអានបានឥឡូវនេះ។ ពួកវាបង្ហាញថា «មិនអាចមើលបាន» មិនមែនសូន្យទេ។"],
};
export const note = (k, t) => t(NOTES[k][0], NOTES[k][1]);

// the name of a branch from the answer's `branches` list (null list or unknown id: a plain "Branch 3")
export const branchLabel = (branches, id, t, isKhmer) => {
  const b = Array.isArray(branches) ? branches.find((x) => x.cinemaId === id) : null;
  return b ? (isKhmer && b.nameKm ? b.nameKm : b.name) : t(`Branch ${id}`, `សាខា ${id}`);
};

// one row per branch of the scope, in branch order: a branch with nothing to report is a real row of zeros (when the part was readable)
export function branchRows(branches, byBranch, zero) {
  const have = new Map((byBranch || []).map((r) => [r.cinemaId, r]));
  const ids = Array.isArray(branches) ? branches.map((b) => b.cinemaId) : [...have.keys()].sort((a, b) => a - b);
  return ids.map((id) => ({ cinemaId: id, ...zero, ...(have.get(id) || {}) }));
}
export const ON_DUTY_ZERO = { onDuty: 0, late: 0, notArrived: 0, later: 0, finished: 0, absent: 0, incomplete: 0 };

// "Needs attention": what is wrong, how many, where it leads. null = could not be read.
export function attentionRows(a, t, branches, isKhmer) {
  if (!a) return [];
  const shortage = a.branchesWithoutShiftTomorrow;
  return [
    { key: "accounts", label: t("Employees whose sign-in account needs action", "និយោជិតដែលគណនីចូលប្រើត្រូវការសកម្មភាព"), value: a.accounts, bad: a.accounts > 0, go: "attention" },
    { key: "incomplete", label: t("Attendance records waiting for a correction", "កំណត់ត្រាវត្តមានកំពុងរង់ចាំការកែ"), value: a.incompleteRecords, bad: a.incompleteRecords > 0, go: "attendance" },
    { key: "photo", label: t("Current staff without a photo", "បុគ្គលិកបច្ចុប្បន្នដែលគ្មានរូបថត"), value: a.withoutPhoto, bad: a.withoutPhoto > 0 },
    { key: "card", label: t("Current staff without an ID card", "បុគ្គលិកបច្ចុប្បន្នដែលគ្មានប័ណ្ណ"), value: a.withoutCard, bad: a.withoutCard > 0 },
    { key: "shifts", label: t("Open branches with no shift planned for tomorrow", "សាខាដែលបើក ហើយគ្មានវេនសម្រាប់ថ្ងៃស្អែក"), value: shortage === null || shortage === undefined ? null : shortage.length,
      bad: Array.isArray(shortage) && shortage.length > 0, names: Array.isArray(shortage) ? shortage.map((id) => branchLabel(branches, id, t, isKhmer)) : [], go: "roster" },
  ];
}

// scans today in plain words (counts only)
export const scannerTotal = (s) => (s ? s.recordedIn + s.recordedOut + s.notValid + s.refused + s.nothingToRecord : null);

// every figure of the on-duty card as [label key, value]: used by the screen and by the tests
export const DUTY_FIGURES = [["onDuty", "On duty now", "កំពុងធ្វើការ"], ["notArrived", "Not arrived", "មិនទាន់មកដល់"], ["later", "Starts later today", "ចាប់ផ្ដើមនៅពេលក្រោយថ្ងៃនេះ"], ["finished", "Finished today", "បានចប់ថ្ងៃនេះ"], ["late", "Late today", "យឺតថ្ងៃនេះ"], ["incomplete", "Incomplete records", "កំណត់ត្រាមិនពេញលេញ"]];
export const dutyTone = (k, v) => (!v ? "" : k === "onDuty" ? "text-emerald-300" : k === "incomplete" ? "text-red-300" : k === "notArrived" || k === "late" ? "text-amber-300" : "");
