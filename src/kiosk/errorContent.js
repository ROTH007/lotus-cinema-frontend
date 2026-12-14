// Text and recovery actions for the Error screen. Each text is [English, Khmer].
// `action` ids are handled in KioskApp: scan, camera, start.
import { RESULT } from "./verifyBooking";

export const CAMERA_DENIED = "CAMERA_DENIED";
export const CAMERA_UNAVAILABLE = "CAMERA_UNAVAILABLE";
export const SCAN_TIMEOUT = "SCAN_TIMEOUT";

// "Please see our staff" for a print that is unclear or failed. No money wording.
const SEE_STAFF_PRINT = {
  title: ["Printing result unclear", "លទ្ធផលបោះពុម្ពមិនច្បាស់"],
  message: ["The print result is not clear. Please see our staff.", "ការបោះពុម្ពមិនច្បាស់។ សូមទាក់ទងបុគ្គលិក។"],
  actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
};

// ErrorScreen falls back to GENERIC for any code that has no entry here.
export const ERROR_CONTENT = {
  GENERIC: {
    title: ["Please see our staff", "សូមទាក់ទងបុគ្គលិក"],
    message: [
      "Something went wrong, so we could not continue. Please see our staff.",
      "មានបញ្ហាមួយបានកើតឡើង ដូច្នេះមិនអាចបន្តបានទេ។ សូមទាក់ទងបុគ្គលិក។",
    ],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  REVIEW_REQUIRED: {
    title: ["This booking needs a check", "ការកក់នេះត្រូវការពិនិត្យ"],
    message: ["This booking needs further checking. Please see our staff.", "ការកក់នេះត្រូវការពិនិត្យបន្ថែម។ សូមទាក់ទងបុគ្គលិក។"],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  UNCERTAIN: SEE_STAFF_PRINT,
  WRONG_CINEMA: {
    title: ["This ticket is for another cinema", "សំបុត្រនេះសម្រាប់រោងកុនផ្សេង"],
    message: [
      "Tickets can only be printed at the cinema that is showing the film. Please see our staff.",
      "អាចបោះពុម្ពសំបុត្របានតែនៅរោងកុនដែលបញ្ចាំងប៉ុណ្ណោះ។ សូមទាក់ទងបុគ្គលិក។",
    ],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  DEVICE_NEEDS_BRANCH: {
    title: ["This kiosk is not set up yet", "គីយ៉ូសនេះមិនទាន់បានរៀបចំទេ"],
    message: ["This kiosk has no cinema assigned. Please see our staff.", "គីយ៉ូសនេះមិនទាន់បានកំណត់រោងកុនទេ។ សូមទាក់ទងបុគ្គលិក។"],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  CANCELLED: {
    title: ["This booking was cancelled", "ការកក់នេះត្រូវបានលុបចោល"],
    message: ["Tickets cannot be printed for this booking. Please see our staff.", "មិនអាចបោះពុម្ពសំបុត្រសម្រាប់ការកក់នេះបានទេ។ សូមទាក់ទងបុគ្គលិក។"],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  BUSY: {
    title: ["This ticket is already printing", "សំបុត្រនេះកំពុងបោះពុម្ព"],
    message: ["Please wait a moment or see our staff.", "សូមរង់ចាំបន្តិច ឬទាក់ទងបុគ្គលិក។"],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  TOKEN_ROTATED: {
    title: ["This QR code was replaced", "កូដ QR នេះត្រូវបានជំនួស"],
    message: ["Please scan the newest QR code from your booking.", "សូមស្កេនកូដ QR ថ្មីបំផុតពីការកក់របស់អ្នក។"],
    actions: [{ id: "scan", primary: true, label: ["Scan again", "ស្កេនម្តងទៀត"] }],
  },
  FAILED_NEEDS_STAFF: SEE_STAFF_PRINT,
  [SCAN_TIMEOUT]: {
    title: ["Scan timed out", "អស់ពេលស្កេន"],
    message: ["No QR code was read in time. Please try again.", "អស់ពេលស្កេន។ សូមចុចព្យាយាមម្ដងទៀត។"],
    // one button: "camera" reopens the scanner and starts the camera again (it does not reset the kiosk)
    actions: [{ id: "camera", primary: true, label: ["Scan again", "ស្កេនម្ដងទៀត"] }],
  },
  [RESULT.INVALID_QR]: {
    title: ["This QR code is not valid", "កូដ QR នេះមិនត្រឹមត្រូវទេ"],
    message: [
      "This is not a Lotus Cinema booking QR code. Please scan the QR code from your booking confirmation.",
      "នេះមិនមែនជាកូដ QR នៃការកក់ Lotus Cinema ទេ។ សូមស្កេនកូដ QR ពីការបញ្ជាក់ការកក់របស់អ្នក។",
    ],
    actions: [{ id: "scan", primary: true, label: ["Scan again", "ស្កេនម្តងទៀត"] }],
  },
  [RESULT.NOT_FOUND]: {
    title: ["Booking not found", "រកមិនឃើញការកក់"],
    message: [
      "We could not find a booking with this code. Please scan your booking QR code again.",
      "យើងរកមិនឃើញការកក់ដែលមានកូដនេះទេ។ សូមស្កេនកូដ QR នៃការកក់របស់អ្នកម្តងទៀត។",
    ],
    actions: [{ id: "scan", primary: true, label: ["Scan QR code", "ស្កេនកូដ QR"] }],
  },
  [RESULT.UNPAID]: {
    title: ["Payment not completed", "ការទូទាត់មិនទាន់បញ្ចប់"],
    message: [
      "This booking has not been paid yet, so tickets cannot be printed. Please complete the payment on the website or ask our staff for help.",
      "ការកក់នេះមិនទាន់បានបង់ប្រាក់ទេ ដូច្នេះមិនអាចបោះពុម្ពសំបុត្របានទេ។ សូមបង់ប្រាក់តាមគេហទំព័រ ឬសុំជំនួយពីបុគ្គលិក។",
    ],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  [RESULT.EXPIRED]: {
    title: ["This booking has expired", "ការកក់នេះផុតកំណត់ហើយ"],
    message: [
      "This booking is no longer valid for printing. Please ask our staff for help.",
      "ការកក់នេះលែងអាចបោះពុម្ពបានទៀតហើយ។ សូមសុំជំនួយពីបុគ្គលិក។",
    ],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  [RESULT.TOO_EARLY]: {
    title: ["Too early to scan", "ឆាប់ពេកក្នុងការស្កេន"],
    message: [
      "You can scan from 2 hours before the showtime.",
      "ការស្កេនអាចធ្វើបានចាប់ពី 2 ម៉ោងមុនម៉ោងចាប់ផ្ដើម។ សូមត្រឡប់មកវិញនៅពេលក្រោយ។",
    ],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  // {DATE} is the show date as dd/mm/yyyy (formatShowDate in verifyBooking.js); the Error screen must fill it in.
  [RESULT.NOT_TODAY]: {
    title: ["Booking is for another day", "ការកក់នេះសម្រាប់ថ្ងៃផ្សេង"],
    message: [
      "This booking is for {DATE}, not today.",
      "ការកក់នេះសម្រាប់ថ្ងៃ {DATE} ទេ។ សូមពិនិត្យកាលបរិច្ឆេទ។",
    ],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  [RESULT.ALREADY_PRINTED]: {
    title: ["Tickets already printed", "សំបុត្របានបោះពុម្ពរួចហើយ"],
    message: [
      "The tickets for this booking were already printed. For a reprint, please ask our staff for help.",
      "សំបុត្រនៃការកក់នេះត្រូវបានបោះពុម្ពរួចហើយ។ បើចង់បោះពុម្ពឡើងវិញ សូមសុំជំនួយពីបុគ្គលិក។",
    ],
    actions: [{ id: "start", primary: true, label: ["Back to start", "ត្រឡប់ទៅដើម"] }],
  },
  [CAMERA_DENIED]: {
    title: ["Camera access was denied", "ការចូលប្រើកាមេរ៉ាត្រូវបានបដិសេធ"],
    message: [
      "We need the camera to scan your QR code. You can allow camera access in the browser and try again, or please see our staff.",
      "យើងត្រូវការកាមេរ៉ាដើម្បីស្កេនកូដ QR របស់អ្នក។ អ្នកអាចអនុញ្ញាតកាមេរ៉ាក្នុងកម្មវិធីរុករក ហើយព្យាយាមម្តងទៀត ឬសូមទាក់ទងបុគ្គលិក។",
    ],
    actions: [
      { id: "camera", primary: true, label: ["Try camera again", "សាកល្បងកាមេរ៉ាម្តងទៀត"] },
      { id: "start", label: ["Back to start", "ត្រឡប់ទៅដើម"] },
    ],
  },
  [CAMERA_UNAVAILABLE]: {
    title: ["Camera not available", "មិនអាចប្រើកាមេរ៉ាបានទេ"],
    message: [
      "No working camera was found on this device. Please see our staff.",
      "រកមិនឃើញកាមេរ៉ាដែលដំណើរការនៅលើឧបករណ៍នេះទេ។ សូមទាក់ទងបុគ្គលិក។",
    ],
    actions: [
      { id: "camera", primary: true, label: ["Try camera again", "សាកល្បងកាមេរ៉ាម្តងទៀត"] },
      { id: "start", label: ["Back to start", "ត្រឡប់ទៅដើម"] },
    ],
  },
};
