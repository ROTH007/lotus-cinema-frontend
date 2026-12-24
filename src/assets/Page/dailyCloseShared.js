// The Daily close report, the pure parts: Phnom Penh day arithmetic and the wording that keeps three things apart:
//   - a PAST day (its figures are not expected to change: sales and refunds are not edited in normal use, but that is no guarantee),
//   - a day that is financially LOCKED (never: this report only reads, nothing is closed or posted),
//   - what is OUTSTANDING right now (labelled with the time it was read, not with the day on screen).
import { formatShop, money } from "./posShared.js";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ms = (d) => Date.parse(`${d}T00:00:00Z`);

// 'YYYY-MM-DD' of the Phnom Penh day containing this instant (UTC+7, no daylight saving)
export const shopDayOf = (now = Date.now()) => new Date(now + 7 * 3600e3).toISOString().slice(0, 10);
export const isDay = (d) => typeof d === "string" && DAY.test(d) && new Date(ms(d)).toISOString().slice(0, 10) === d;
export const shiftDay = (d, delta) => (isDay(d) ? new Date(ms(d) + delta * 86400e3).toISOString().slice(0, 10) : d);
// the date picker and the arrows never go past today
export const clampDay = (d, today) => (!isDay(d) ? today : d > today ? today : d);
export const canGoNext = (d, today) => isDay(d) && d < today;

// a net can be below zero when a day refunds more than it sold: show "− $0.50", not "$-0.50"
export const signedMoney = (cents) => (Number(cents) < 0 ? `− ${money(-cents)}` : money(cents));

export const BANNER = {
  today: ["Today so far. The day is still open, so these figures can still change until midnight (Phnom Penh time).", "ថ្ងៃនេះមកដល់ពេលនេះ។ ថ្ងៃនៅមិនទាន់ចប់ ដូច្នេះតួលេខអាចនៅផ្លាស់ប្ដូរ រហូតដល់ពាក់កណ្ដាលអធ្រាត្រ (ម៉ោងភ្នំពេញ)។"],
  past: ["A past day. Sales and refunds are not edited in normal use, so these figures are not expected to change, but that is not a guarantee: the day is not financially locked or closed, and this report only reads.", "ថ្ងៃកន្លងមក។ ក្នុងការប្រើប្រាស់ធម្មតា ការលក់ និងការសងប្រាក់មិនត្រូវបានកែទេ ដូច្នេះតួលេខទាំងនេះមិនរំពឹងថាផ្លាស់ប្ដូរទេ ប៉ុន្តែនេះមិនមែនជាការធានាទេ៖ ថ្ងៃនេះមិនត្រូវបានចាក់សោផ្នែកហិរញ្ញវត្ថុ ឬបិទទេ ហើយរបាយការណ៍នេះគ្រាន់តែអានប៉ុណ្ណោះ។"],
};
export const READ_ONLY_NOTE = ["Read-only. Looking at this report locks, posts or changes nothing. POS cash sales only: online ticket bookings are not included.", "អានតែប៉ុណ្ណោះ។ ការមើលរបាយការណ៍នេះមិនចាក់សោ មិនកត់ត្រា ឬផ្លាស់ប្ដូរអ្វីទេ។ ការលក់សាច់ប្រាក់តាម POS ប៉ុណ្ណោះ៖ មិនរួមបញ្ចូលការកក់សំបុត្រតាមអ៊ីនធឺណិតទេ។"];
export const dayBanner = (isToday, t) => { const b = isToday ? BANNER.today : BANNER.past; return t(b[0], b[1]); };

// "Outstanding right now" lines. `asOf` is when the server read them: they belong to that moment, not to the day on screen.
export function openLines(open, t, money) {
  if (!open) return [];
  const out = [];
  const p = open.pending, a = open.approvedNotRefunded;
  if (p && p.count > 0) out.push(t(`${p.count} void request(s) waiting for a decision (${money(p.cents)}), the oldest asked ${formatShop(p.oldestRequestedAt)}.`, `សំណើលុប ${p.count} កំពុងរង់ចាំការសម្រេច (${money(p.cents)}) ចាស់បំផុតបានស្នើ ${formatShop(p.oldestRequestedAt)}។`));
  if (a && a.count > 0) out.push(t(`${a.count} approved refund(s) (${money(a.cents)}) not paid out yet; the first approval ends ${formatShop(a.firstExpiresAt)}.`, `ការសងប្រាក់ដែលបានយល់ព្រម ${a.count} (${money(a.cents)}) មិនទាន់បានសង ការយល់ព្រមដំបូងផុតកំណត់ ${formatShop(a.firstExpiresAt)}។`));
  return out;
}
export const openHeading = (open, t) => t(`Outstanding right now (as of ${formatShop(open.asOf)}, Phnom Penh time), whichever day is shown above`, `នៅសល់ឥឡូវនេះ (ត្រឹម ${formatShop(open.asOf)} ម៉ោងភ្នំពេញ) មិនថាថ្ងៃដែលបង្ហាញខាងលើជាថ្ងៃណាទេ`);
export const OPEN_NOTE = ["Information only: these are not in any total. A refund counts on the day its cash actually goes back.", "ព័ត៌មានប៉ុណ្ណោះ៖ មិនរាប់បញ្ចូលក្នុងតួលេខសរុបទេ។ ការសងប្រាក់រាប់នៅថ្ងៃដែលប្រាក់ត្រូវបានសងពិតប្រាកដ។"];
