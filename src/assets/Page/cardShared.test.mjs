// HR-4a card helpers: the photo crop, file checks, print page rules and card layout constants.
import test from "node:test";
import assert from "node:assert";
import { A4, CARD_MM, PHOTO, cardSerial, cropRect, fontsReady, lowResolution, photoFileProblem, printCss, revokeKind } from "./cardShared.js";

test("the crop is always 3:4, inside the picture, and zoom narrows it", () => {
  for (const [w, h] of [[4000, 3000], [3000, 4000], [1200, 1200], [300, 400], [900, 600]]) {
    for (const [z, px, py] of [[1, 0.5, 0.5], [2, 0, 0], [2, 1, 1], [4, 0.3, 0.7], [9, 5, -3]]) {
      const r = cropRect(w, h, z, px, py);
      assert.ok(Math.abs(r.w / r.h - 0.75) < 1e-9, `${w}x${h} z${z}: ratio ${r.w / r.h}`);
      assert.ok(r.x >= -1e-9 && r.y >= -1e-9 && r.x + r.w <= w + 1e-6 && r.y + r.h <= h + 1e-6, `${w}x${h} z${z}: inside`);
    }
  }
  const full = cropRect(4000, 3000, 1), half = cropRect(4000, 3000, 2);
  assert.strictEqual(full.h, 3000); assert.strictEqual(half.h, 1500); assert.strictEqual(half.w, 1125);
  assert.deepStrictEqual(cropRect(3000, 4000, 1, 0.5, 0.5), { x: 0, y: 0, w: 3000, h: 4000 });
  assert.ok(lowResolution(cropRect(400, 300, 1)) && !lowResolution(cropRect(4000, 3000, 1)));
});

test("a photo file: empty, wrong type and huge files are refused before any upload", () => {
  assert.strictEqual(photoFileProblem(null), "EMPTY"); assert.strictEqual(photoFileProblem({ size: 0, type: "image/jpeg" }), "EMPTY");
  assert.strictEqual(photoFileProblem({ size: 1000, type: "image/gif" }), "TYPE"); assert.strictEqual(photoFileProblem({ size: 1000, type: "image/svg+xml" }), "TYPE");
  assert.strictEqual(photoFileProblem({ size: PHOTO.maxInputBytes + 1, type: "image/png" }), "SIZE");
  for (const type of ["image/jpeg", "image/png", "image/webp"]) assert.strictEqual(photoFileProblem({ size: 5000, type }), null);
});

test("print rules: the page is the card (CR80) or A4, colour is kept, and nothing else prints", () => {
  const cr = printCss("CR80"), a4 = printCss("A4");
  assert.ok(cr.includes("size: 85.6mm 54mm") && a4.includes("size: A4"));
  for (const css of [cr, a4]) { assert.ok(css.includes("margin: 0") && css.includes("print-color-adjust: exact") && css.includes("body > *:not(#lotus-card-print) { display: none !important; }")); }
  assert.ok(printCss("anything else").includes("85.6mm 54mm"), "unknown layout falls back to the card size");
});

test("A4 layout: both faces fit on the sheet with room for cut marks, centred", () => {
  for (const f of [A4.front, A4.back]) { assert.ok(f.x - A4.mark >= 0 && f.x + CARD_MM.w + A4.mark <= A4.w && f.y - A4.mark >= 0 && f.y + CARD_MM.h + A4.mark <= A4.h); assert.ok(Math.abs(f.x * 2 + CARD_MM.w - A4.w) < 1e-9); }
  assert.ok(A4.back.y >= A4.front.y + CARD_MM.h + 2 * A4.mark, "the faces do not touch");
});

test("card serial and the revoke reasons read in both languages", () => {
  assert.strictEqual(cardSerial({ id: 12 }), "#00012"); assert.strictEqual(cardSerial(null), "");
  const t = (en, km) => `${en}|${km}`;
  assert.ok(revokeKind("REISSUED", t).startsWith("Replaced by a new card|")); assert.ok(revokeKind("EMPLOYMENT_ENDED", t).startsWith("Employment ended|")); assert.strictEqual(revokeKind("OTHER", t), "OTHER");
});

test("the print page names the on-screen card fonts (the global * rule would give the body-attached card Dangrek) for both layouts", () => {
  for (const layout of ["CR80", "A4"]) {
    const css = printCss(layout);
    assert.ok(/#lotus-card-print, #lotus-card-print \* \{ font-family: "Inter", "Kantumruy Pro", sans-serif; \}/.test(css), layout);
    assert.ok(!/Dangrek/.test(css));
  }
});

test("fontsReady asks for both families and waits for document.fonts.ready; a failing font API never blocks printing", async () => {
  const calls = []; let ready = false;
  await fontsReady({ fonts: { load: async (f) => { calls.push(f); }, get ready() { ready = true; return Promise.resolve(); } } });
  assert.ok(calls.some((f) => /Inter/.test(f)) && calls.some((f) => /Kantumruy Pro/.test(f)) && ready);
  await fontsReady({ fonts: { load: async () => { throw new Error("no font"); }, ready: Promise.resolve() } });
});
