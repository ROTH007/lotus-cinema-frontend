// Offers & Promotions — LOCAL DATA (option A, like data/branches.js).
//
// Only three codes are REAL: WELCOME10, STUDENT20 and LOTUS15. They exist in
// the backend `coupons` table and are applied by the server at checkout
// (percentage off seats + snacks in one booking). Every other entry is
// SAMPLE, DISPLAY-ONLY: it has no code, cannot be applied at checkout, and is
// shown with a "Sample" label.
//
// Replace with an offers table + API later (option C).
//
// Fields
//   id          unique id
//   category    "tickets" | "snacks" | "combos"
//   code        real coupon code, or null for sample offers
//   sample      true = display-only, not redeemable
//   featured    one offer shown large at the top
//   discount    short label, e.g. "10% OFF"
//   start, end  "YYYY-MM-DD", inclusive, local date. Outside this range the
//               offer is hidden.
//   image       optional banner image URL (a dark placeholder is used if empty)
export const OFFERS = [
  {
    id: "welcome10",
    category: "tickets",
    code: "WELCOME10",
    sample: false,
    featured: true,
    discount: "10% OFF",
    title: "Welcome to Lotus Cinema",
    titleKm: "សូមស្វាគមន៍មកកាន់ Lotus Cinema",
    description: "Take 10% off your seats and snacks in one booking.",
    descriptionKm: "បញ្ចុះតម្លៃ ១០% លើកៅអី និងអាហារសម្រន់ ក្នុងការកក់មួយ។",
    terms:
      "Enter the code on the Payment step. One code per booking. The discount applies to seats and snacks in that booking.",
    termsKm:
      "បញ្ចូលកូដនៅជំហានទូទាត់។ កូដមួយសម្រាប់ការកក់មួយ។ ការបញ្ចុះតម្លៃអនុវត្តលើកៅអី និងអាហារសម្រន់ក្នុងការកក់នោះ។",
    start: "2026-01-01",
    end: "2027-12-31",
    image: "",
  },
  {
    id: "student20",
    category: "tickets",
    code: "STUDENT20",
    sample: false,
    featured: false,
    discount: "20% OFF",
    title: "Student Discount",
    titleKm: "ការបញ្ចុះតម្លៃសម្រាប់សិស្សនិស្សិត",
    description: "Students save 20% on seats and snacks in one booking.",
    descriptionKm: "សិស្សនិស្សិតសន្សំ ២០% លើកៅអី និងអាហារសម្រន់ ក្នុងការកក់មួយ។",
    terms:
      "Enter the code on the Payment step. One code per booking. The discount applies to seats and snacks in that booking.",
    termsKm:
      "បញ្ចូលកូដនៅជំហានទូទាត់។ កូដមួយសម្រាប់ការកក់មួយ។ ការបញ្ចុះតម្លៃអនុវត្តលើកៅអី និងអាហារសម្រន់ក្នុងការកក់នោះ។",
    start: "2026-01-01",
    end: "2027-12-31",
    image: "",
  },
  {
    id: "lotus15",
    category: "tickets",
    code: "LOTUS15",
    sample: false,
    featured: false,
    discount: "15% OFF",
    title: "Lotus 15",
    titleKm: "Lotus 15",
    description: "15% off your seats and snacks in one booking.",
    descriptionKm: "បញ្ចុះតម្លៃ ១៥% លើកៅអី និងអាហារសម្រន់ ក្នុងការកក់មួយ។",
    terms:
      "Enter the code on the Payment step. One code per booking. The discount applies to seats and snacks in that booking.",
    termsKm:
      "បញ្ចូលកូដនៅជំហានទូទាត់។ កូដមួយសម្រាប់ការកក់មួយ។ ការបញ្ចុះតម្លៃអនុវត្តលើកៅអី និងអាហារសម្រន់ក្នុងការកក់នោះ។",
    start: "2026-01-01",
    end: "2027-12-31",
    image: "",
  },

  // ---------- SAMPLE, DISPLAY-ONLY (no code, not redeemable) ----------
  {
    id: "sample-tuesday",
    category: "tickets",
    code: null,
    sample: true,
    featured: false,
    discount: "SAMPLE",
    title: "Tuesday Movie Night",
    titleKm: "រាត្រីភាពយន្តថ្ងៃអង្គារ",
    description: "Example of a weekday ticket deal. Not available yet.",
    descriptionKm: "ឧទាហរណ៍នៃការផ្តល់ជូនសំបុត្រថ្ងៃធ្វើការ។ មិនទាន់មានទេ។",
    terms: "Sample offer for display only. It cannot be used at checkout.",
    termsKm: "ការផ្តល់ជូនគំរូសម្រាប់បង្ហាញតែប៉ុណ្ណោះ។ មិនអាចប្រើនៅពេលទូទាត់បានទេ។",
    start: "2026-01-01",
    end: "2027-12-31",
    image: "",
  },
  {
    id: "sample-popcorn",
    category: "snacks",
    code: null,
    sample: true,
    featured: false,
    discount: "SAMPLE",
    title: "Popcorn Size Upgrade",
    titleKm: "ដំឡើងទំហំពោតលីង",
    description: "Example of a snack deal. Not available yet.",
    descriptionKm: "ឧទាហរណ៍នៃការផ្តល់ជូនអាហារសម្រន់។ មិនទាន់មានទេ។",
    terms: "Sample offer for display only. It cannot be used at checkout.",
    termsKm: "ការផ្តល់ជូនគំរូសម្រាប់បង្ហាញតែប៉ុណ្ណោះ។ មិនអាចប្រើនៅពេលទូទាត់បានទេ។",
    start: "2026-01-01",
    end: "2027-12-31",
    image: "",
  },
  {
    id: "sample-bundle",
    category: "combos",
    code: null,
    sample: true,
    featured: false,
    discount: "SAMPLE",
    title: "Ticket + Popcorn Bundle",
    titleKm: "ឈុតសំបុត្រ + ពោតលីង",
    description: "Example of a ticket and snack bundle. Not available yet.",
    descriptionKm: "ឧទាហរណ៍នៃឈុតសំបុត្រ និងអាហារសម្រន់។ មិនទាន់មានទេ។",
    terms:
      "Sample offer for display only. Checkout does not support ticket + snack bundles yet.",
    termsKm:
      "ការផ្តល់ជូនគំរូសម្រាប់បង្ហាញតែប៉ុណ្ណោះ។ ការទូទាត់មិនទាន់គាំទ្រឈុតសំបុត្រ + អាហារសម្រន់ទេ។",
    start: "2026-01-01",
    end: "2027-12-31",
    image: "",
  },
  {
    // Already ended — kept to show that expired offers are hidden.
    id: "sample-november",
    category: "tickets",
    code: null,
    sample: true,
    featured: false,
    discount: "SAMPLE",
    title: "November Early Bird",
    titleKm: "ការផ្តល់ជូនដំបូងខែវិច្ឆិកា",
    description: "Example of an offer that has ended. It should not be shown.",
    descriptionKm: "ឧទាហរណ៍នៃការផ្តល់ជូនដែលបានបញ្ចប់។ មិនគួរបង្ហាញទេ។",
    terms: "Sample offer for display only.",
    termsKm: "ការផ្តល់ជូនគំរូសម្រាប់បង្ហាញតែប៉ុណ្ណោះ។",
    start: "2026-11-01",
    end: "2026-11-30",
    image: "",
  },
];
