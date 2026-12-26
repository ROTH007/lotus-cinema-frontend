// Telegram panel wording (English and Khmer) and error mapping. No component code, so it can be tested on its own.
import { loadError } from "./systemStatusShared.js";

export const NOTES = {
  alerts: ["Sent to the private admin chat, once per event: a void request waiting, a branch request waiting, and system warnings. Nothing is sent about customers, receipts, reasons or single sales.",
    "ផ្ញើទៅក្រុមសន្ទនាឯកជនរបស់អ្នកគ្រប់គ្រង ម្តងក្នុងមួយព្រឹត្តិការណ៍៖ សំណើលុបការលក់កំពុងរង់ចាំ សំណើសាខាកំពុងរង់ចាំ និងការព្រមានប្រព័ន្ធ។ គ្មានអ្វីអំពីអតិថិជន វិក្កយបត្រ មូលហេតុ ឬការលក់នីមួយៗត្រូវបានផ្ញើទេ។"],
  restart: ["Which alerts were already sent is kept in the server's memory. After a restart (a sleeping free server restarts), an item that is still open can be sent once more. At most 30 alerts an hour.",
    "ការចងចាំថាការជូនដំណឹងណាបានផ្ញើរួច រក្សាទុកក្នុងអង្គចងចាំម៉ាស៊ីនមេ។ បន្ទាប់ពីចាប់ផ្តើមឡើងវិញ (ម៉ាស៊ីនមេឥតគិតថ្លៃដែលដេកនឹងចាប់ផ្តើមឡើងវិញ) ធាតុដែលនៅបើកអាចត្រូវបានផ្ញើម្តងទៀត។ យ៉ាងច្រើន ៣០ ការជូនដំណឹងក្នុងមួយម៉ោង។"],
  report: ["The report is POS sales so far today (Phnom Penh time) with the time it was made. It is not a closed day and does not include online bookings.",
    "របាយការណ៍គឺការលក់ POS រហូតមកដល់ពេលនេះថ្ងៃនេះ (ម៉ោងភ្នំពេញ) ព្រមទាំងម៉ោងដែលបង្កើត។ វាមិនមែនជាថ្ងៃបិទទេ ហើយមិនរួមបញ្ចូលការកក់តាមអ៊ីនធឺណិតទេ។"],
  hr: ["HR alerts, once per event: an employment ended while the sign-in account is still active, and unknown cards scanned again and again at a staff scanner. The HR summary is counts and branch names only: never a name, number, phone, photo or card.",
    "ការជូនដំណឹង HR ម្តងក្នុងមួយព្រឹត្តិការណ៍៖ ការងារបញ្ចប់ ប៉ុន្តែគណនីចូលនៅតែសកម្ម និងកាតមិនស្គាល់ត្រូវបានស្កេនម្តងហើយម្តងទៀត។ សង្ខេប HR មានតែចំនួន និងឈ្មោះសាខា៖ គ្មានឈ្មោះ លេខ ទូរសព្ទ រូបថត ឬកាតឡើយ។"],
  notSet: ["Telegram is not set up on this server. The owner sets the bot token and the admin chat id in the hosting settings (never in this screen).",
    "Telegram មិនទាន់បានរៀបចំលើម៉ាស៊ីនមេនេះទេ។ ម្ចាស់កំណត់ token របស់ bot និងលេខសន្ទនាអ្នកគ្រប់គ្រងក្នុងការកំណត់ម៉ាស៊ីនបង្ហោះ (មិនមែនក្នុងអេក្រង់នេះទេ)។"],
};
export const note = (k, t) => t(NOTES[k][0], NOTES[k][1]);

// what the person is told when a send did not work; the server never sends detail, so neither do we
export function sendError(e, t) {
  if (e && e.code === "NOT_CONFIGURED") return note("notSet", t);
  if (e && e.code === "SEND_IN_PROGRESS") return t("A message is already being sent. Wait a moment.", "កំពុងផ្ញើសារមួយរួចហើយ។ សូមរង់ចាំបន្តិច។");
  if (e && e.code === "SEND_FAILED") return t("Telegram did not accept the message. Nothing else was changed. Check the bot and the chat in Telegram.", "Telegram មិនទទួលសារទេ។ គ្មានអ្វីផ្សេងត្រូវបានផ្លាស់ប្តូរទេ។ សូមពិនិត្យ bot និងការសន្ទនាក្នុង Telegram។");
  if (e && e.status === 429) return t("Too many sends. Wait a minute.", "ផ្ញើច្រើនពេក។ សូមរង់ចាំមួយនាទី។");
  return loadError(e, t);
}

export const KIND = { test: ["test message", "សារសាកល្បង"], report: ["today's report", "របាយការណ៍ថ្ងៃនេះ"], "hr-summary": ["HR summary", "សង្ខេប HR"], alert: ["alert", "ការជូនដំណឹង"] };
