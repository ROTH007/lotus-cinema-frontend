// The Live dashboard, the pure parts: wording (English and Khmer), screening and occupancy looks, and how old the data is.
// Rule for the screen: a part the server could not read is shown as "not available", never as 0; old data says it is old.
import { formatShop } from "./posShared.js";

export const OLD_AFTER_SECONDS = 180; // the poll runs every minute: three minutes without a fresh answer is worth a warning

export const dataAgeSeconds = (generatedAt, now = Date.now()) => {
  const at = Date.parse(generatedAt);
  return Number.isFinite(at) ? Math.max(0, Math.round((now - at) / 1000)) : null;
};
export const isOld = (seconds) => seconds === null || seconds > OLD_AFTER_SECONDS;
// "10:04" in Phnom Penh, from the server's own clock
export const updatedAt = (generatedAt) => (generatedAt ? formatShop(generatedAt).slice(11) : "");

export const SCREENING = {
  UPCOMING: { en: "Upcoming", km: "នឹងចាប់ផ្ដើម", cls: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  STARTED: { en: "Now showing", km: "កំពុងបញ្ចាំង", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  ENDED: { en: "Ended", km: "ចប់ហើយ", cls: "bg-gray-700/50 text-gray-300 border-gray-600/40" },
};
export const screeningMeta = (state) => SCREENING[state] || SCREENING.UPCOMING;
export const screeningTitle = (s, isKhmer) => (isKhmer && s.titleKm) || s.title;
export const occupancyBar = (pct) => (pct >= 80 ? "bg-emerald-500" : pct >= 40 ? "bg-sky-500" : "bg-amber-500");

export const SYSTEM_LEVEL = {
  ok: { en: "Healthy", km: "ដំណើរការល្អ", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  attention: { en: "Needs attention", km: "ត្រូវការការយកចិត្តទុកដាក់", cls: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30" },
  critical: { en: "Problem", km: "មានបញ្ហា", cls: "bg-red-600/15 text-red-300 border-red-500/40" },
};

export const NOTES = {
  separate: ["POS sales and online bookings are separate figures from separate systems. They are not added together, so nothing is counted twice.", "ការលក់ POS និងការកក់តាមអ៊ីនធឺណិតជាតួលេខដាច់ពីគ្នា មកពីប្រព័ន្ធផ្សេងគ្នា។ មិនបូកបញ្ចូលគ្នាទេ ដូច្នេះគ្មានអ្វីរាប់ពីរដងឡើយ។"],
  pos: ["POS cash sales made today; a refund counts on the day the cash went back.", "ការលក់សាច់ប្រាក់តាម POS នៅថ្ងៃនេះ។ ការសងប្រាក់រាប់នៅថ្ងៃដែលប្រាក់ត្រូវបានសង។"],
  online: ["Counts bookings that are confirmed and paid, dated by the day the booking was created (Phnom Penh time), not the day it was paid. Payments still pending are not revenue yet and are shown apart.", "រាប់ការកក់ដែលបានបញ្ជាក់ និងបានបង់ប្រាក់ តាមថ្ងៃដែលបង្កើតការកក់ (ម៉ោងភ្នំពេញ) មិនមែនថ្ងៃបង់ប្រាក់ទេ។ ការបង់ប្រាក់ដែលនៅរង់ចាំមិនទាន់ជាចំណូលទេ ហើយបង្ហាញដោយឡែក។"],
  tills: ["Till activity is kept in the server's memory and starts again from zero when it restarts. It shows requests, not connectivity.", "សកម្មភាពម៉ាស៊ីនលក់ត្រូវបានរក្សាទុកក្នុងអង្គចងចាំម៉ាស៊ីនមេ ហើយចាប់ផ្ដើមពីសូន្យឡើងវិញពេលវាចាប់ផ្ដើមឡើងវិញ។ វាបង្ហាញសំណើ មិនមែនការតភ្ជាប់ទេ។"],
  unavailable: ["Not available right now. This is not zero: the data could not be read.", "មិនអាចមើលបានឥឡូវនេះ។ នេះមិនមែនសូន្យទេ៖ មិនអាចអានទិន្នន័យបាន។"],
  screeningsLimit: ["Only the first 80 screenings are listed.", "បញ្ជីបង្ហាញត្រឹមការបញ្ចាំង ៨០ ដំបូងប៉ុណ្ណោះ។"],
};
export const note = (key, t) => t(NOTES[key][0], NOTES[key][1]);
