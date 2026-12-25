// HR-4b QR attendance scan: the pieces of the scan screen that need no browser, so they can be tested on their own.
// The QR text is checked HERE before anything is sent: only a Lotus employee card (LC1. + 43 characters) ever leaves the page; any other QR (a ticket, a link, a
// phone number) is answered on the screen and never reaches the server.
export const CARD_QR = /^LC1\.[A-Za-z0-9_-]{43}$/;
export const parseCardQr = (text) => (typeof text === "string" && CARD_QR.test(text) ? text : null);

// seconds left of the 60-second confirmation, from the server's expiry (the server decides; this only shows the count)
export const secondsLeft = (expiresAt, nowMs = Date.now()) => Math.max(0, Math.ceil((Date.parse(expiresAt) - nowMs) / 1000));

export const ACTION_LABEL = { IN: ["Check in", "ចូលធ្វើការ"], OUT: ["Check out", "ចេញពីការងារ"] };
export const actionLabel = (a, t) => (ACTION_LABEL[a] ? t(ACTION_LABEL[a][0], ACTION_LABEL[a][1]) : "");

const NOTE = {
  CARD_NOT_VALID: ["Card not valid.", "ប័ណ្ណមិនត្រឹមត្រូវទេ។"],
  NOT_EMPLOYEE_CARD: ["This is not a Lotus employee card.", "នេះមិនមែនជាប័ណ្ណនិយោជិតរបស់ Lotus ទេ។"],
  NOTHING_TO_RECORD: ["Nothing to record for this card at this branch right now.", "គ្មានអ្វីត្រូវកត់ត្រាសម្រាប់ប័ណ្ណនេះនៅសាខានេះឥឡូវនេះទេ។"],
  DUPLICATE_SCAN: ["This card was just recorded.", "ប័ណ្ណនេះទើបតែត្រូវបានកត់ត្រា។"],
  TICKET_EXPIRED: ["The confirmation expired (60 seconds). Scan the card again.", "ការបញ្ជាក់ផុតកំណត់ (៦០ វិនាទី)។ សូមស្កេនប័ណ្ណម្ដងទៀត។"],
  TICKET_USED: ["This confirmation was already used.", "ការបញ្ជាក់នេះត្រូវបានប្រើរួចហើយ។"],
  TICKET_STALE: ["Things changed since the scan. Scan the card again.", "មានការផ្លាស់ប្ដូរតាំងពីស្កេន។ សូមស្កេនប័ណ្ណម្ដងទៀត។"],
  TICKET_INVALID: ["This confirmation is not valid. Scan the card again.", "ការបញ្ជាក់នេះមិនត្រឹមត្រូវទេ។ សូមស្កេនប័ណ្ណម្ដងទៀត។"],
  TOO_MANY_INVALID: ["Too many cards that are not valid. Wait a minute.", "ប័ណ្ណមិនត្រឹមត្រូវច្រើនពេក។ សូមរង់ចាំមួយនាទី។"],
  CARD_NOT_CONFIGURED: ["Cards are not set up on this server yet. Ask the administrator.", "ប័ណ្ណមិនទាន់ត្រូវបានរៀបចំនៅលើម៉ាស៊ីនបម្រើនេះទេ។ សូមសួរអ្នកគ្រប់គ្រង។"],
  SCANS_NOT_SET_UP: ["Card scanning is not set up on this database yet. Ask the administrator.", "ការស្កេនប័ណ្ណមិនទាន់ត្រូវបានរៀបចំទេ។ សូមសួរអ្នកគ្រប់គ្រង។"],
  CAMERA_DENIED: ["The camera is blocked. Allow the camera for this site in the browser settings, then try again.", "កាមេរ៉ាត្រូវបានរារាំង។ សូមអនុញ្ញាតកាមេរ៉ាសម្រាប់គេហទំព័រនេះក្នុងការកំណត់កម្មវិធីរុករក រួចព្យាយាមម្ដងទៀត។"],
  CAMERA_UNAVAILABLE: ["No camera could be used on this device.", "មិនអាចប្រើកាមេរ៉ាលើឧបករណ៍នេះបានទេ។"],
  SCAN_TIMEOUT: ["No card was found. Hold the QR code in front of the camera and try again.", "រកមិនឃើញប័ណ្ណទេ។ សូមដាក់ QR នៅមុខកាមេរ៉ា រួចព្យាយាមម្ដងទៀត។"],
};
export const scanErrorCodes = () => Object.keys(NOTE);
export const scanNote = (code, t) => (NOTE[code] ? t(NOTE[code][0], NOTE[code][1]) : null);
// the server's answer (or a camera code) in plain words; the attendance rule messages (ALREADY_CHECKED_IN, TOO_SOON ...) come from the attendance screen's own list
export function scanError(e, t, fallback) {
  const code = typeof e === "string" ? e : e && e.code;
  return scanNote(code, t) || (fallback ? fallback(e, t) : t("Something went wrong. Try again.", "មានបញ្ហា។ សូមព្យាយាមម្ដងទៀត។"));
}

// The standalone scanner page (/staff-scanner). Same people as the server's scan routes: HR, Superadmin, managers. The page gate is cosmetic; the server checks the role and the branch on every call.
export const SCANNER_PATH = "/staff-scanner";
export const canUseScanner = (role) => role === "HR" || role === "SUPERADMIN" || role === "MANAGER";
// where "Back" goes: the screen this person came from (HR page, Superadmin HR section, manager Staff tab)
export const scannerHome = (role) => (role === "MANAGER" ? "/manager" : role === "SUPERADMIN" ? "/approvals?section=hr" : "/hr");
// after sign-in, only the scanner itself is a valid place to return to (a fixed path, never a value taken from the address bar)
export const afterSignIn = (from, role, fallback) => (from === SCANNER_PATH && canUseScanner(role) ? SCANNER_PATH : fallback);
