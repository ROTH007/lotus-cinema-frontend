// HR-4a: employee ID cards. Pure helpers (no React, no network) so they can be tested with node:test.
// The card is drawn in millimetres: CR80 (85.6 x 54 mm, the standard plastic card) or an A4 sheet with the same two faces and cut marks.
export const CARD_MM = { w: 85.6, h: 54 };
export const LAYOUTS = ["CR80", "A4"];
export const BRAND = { red: "#dc2626", redDark: "#991b1b", black: "#0b0b0e", panel: "#17171c" };

// The photo: cropped to 3:4 in the browser and re-encoded (that drops camera metadata at the source; the server rebuilds the file again and refuses anything else).
export const PHOTO = { w: 600, h: 800, quality: 0.88, minSide: 200, maxInputBytes: 12 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// The source rectangle of the 3:4 crop. zoom 1 = the largest 3:4 box that fits; px / py (0..1) slide it inside the picture.
export function cropRect(imgW, imgH, zoom = 1, px = 0.5, py = 0.5) {
  const unit = Math.min(imgW / 3, imgH / 4);
  const z = clamp(Number(zoom) || 1, 1, 4);
  const w = (3 * unit) / z, h = (4 * unit) / z;
  return { x: (imgW - w) * clamp(Number(px), 0, 1), y: (imgH - h) * clamp(Number(py), 0, 1), w, h };
}
// a crop narrower than this many source pixels will look soft at 600 px
export const lowResolution = (rect) => rect.w < 300;

// null when the chosen file may be tried; otherwise why not
export function photoFileProblem(file) {
  if (!file || !file.size) return "EMPTY";
  if (!PHOTO.types.includes(file.type)) return "TYPE";
  if (file.size > PHOTO.maxInputBytes) return "SIZE";
  return null;
}

// What the browser is told when the print dialog opens. The card must be the only thing on the paper, in colour, at its real size.
const PRINT_FONT = '"Inter", "Kantumruy Pro", sans-serif';

// Inter has no Khmer glyphs, so Khmer text falls through to Kantumruy Pro: one stack serves both languages
// the card is hidden on screen, so the browser has not loaded its fonts yet: ask for them, then wait for document.fonts.ready
export async function fontsReady(doc = document) {
  const faces = ['400 12px "Inter"', '700 12px "Inter"', '400 12px "Kantumruy Pro"', '700 12px "Kantumruy Pro"'];
  try { await Promise.all(faces.map((f, i) => doc.fonts.load(f, i > 1 ? "ក" : "A"))); await doc.fonts.ready; } catch { /* print with what is there */ }
}

export function printCss(layout) {
  const page = layout === "A4" ? "A4" : `${CARD_MM.w}mm ${CARD_MM.h}mm`;
  return [
    `@page { size: ${page}; margin: 0; }`,
    "@media print {",
    "  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }",
    "  body > *:not(#lotus-card-print) { display: none !important; }",
    "  #lotus-card-print { display: block !important; }",
    "  #lotus-card-print * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }",
    // the global `*` rule gives every element Dangrek and the card is attached to <body>: use the same fonts as the on-screen preview
    `  #lotus-card-print, #lotus-card-print * { font-family: ${PRINT_FONT}; }`,
    "}",
  ].join("\n");
}

// A4: both faces on one sheet, a clear gap, and corner cut marks 2 mm outside each card.
export const A4 = {
  w: 210, h: 297, mark: 4, gap: 2,
  front: { x: (210 - CARD_MM.w) / 2, y: 40 },
  back: { x: (210 - CARD_MM.w) / 2, y: 40 + CARD_MM.h + 30 },
};

export const cardSerial = (card) => (card && card.id ? `#${String(card.id).padStart(5, "0")}` : "");

// how a card ended, in the reader's language
export const REVOKE_KIND = {
  MANUAL: ["Revoked", "ត្រូវបានដកហូត"],
  REISSUED: ["Replaced by a new card", "ត្រូវបានជំនួសដោយប័ណ្ណថ្មី"],
  EMPLOYMENT_ENDED: ["Employment ended", "ការងារបានបញ្ចប់"],
};
export const revokeKind = (k, t) => (REVOKE_KIND[k] ? t(REVOKE_KIND[k][0], REVOKE_KIND[k][1]) : k);
