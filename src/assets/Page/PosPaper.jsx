// The look shared by the till receipt and the void slip: one monochrome 80 mm thermal-paper identity.
// Presentation only. Every name, time and amount arrives as a prop from the sale or void record; nothing is made up here.
// Black ink only (no greys in print), long text wraps instead of clipping, and numbers use tabular figures so columns line up.
import React from "react";
import { money, itemLabel } from "./posShared";

// Which sheet prints is decided by the body's data-printing flag: the void slip sets "slip" while its dialog is open, the receipt otherwise.
const CSS = `
.lp { position: relative; width: 100%; max-width: 320px; margin: 0 auto; padding: 22px 18px 24px; background: #fff; color: #000;
  font-size: 12px; line-height: 1.45; font-variant-numeric: tabular-nums; overflow-wrap: anywhere;
  border-radius: 6px 6px 0 0; box-shadow: 0 18px 40px -12px rgba(0,0,0,.6); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
/* the app sets Dangrek on every element with a global * rule; the paper uses its own plain type, like the Superadmin pages do */
.lp, .lp * { font-family: Inter, "Kantumruy Pro", system-ui, sans-serif; }
.lp * { font-weight: inherit; } /* the same global rule pins weight 400 on every element, which would flatten the bold totals */
.lp[lang="km"], .lp[lang="km"] * { font-family: "Kantumruy Pro", Inter, system-ui, sans-serif; }
.lp[lang="km"] { line-height: 1.7; }
.lp::after { content: ""; position: absolute; left: 0; right: 0; bottom: -9px; height: 9px; background: conic-gradient(from 135deg at top, #fff 90deg, transparent 0) 50% 0 / 12px 9px repeat-x; }
.lp-head { text-align: center; }
.lp-logo { display: block; height: 62px; width: auto; margin: 0 auto 8px; }
.lp-branch { font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
.lp[lang="km"] .lp-branch, .lp[lang="km"] .lp-k { letter-spacing: 0; }
.lp-title { display: inline-block; margin-top: 10px; padding: 3px 14px; border: 2px solid #000; font-size: 13px; font-weight: 800; letter-spacing: .2em; text-transform: uppercase; }
.lp-ref { margin: 8px 0 0; font-size: 16px; font-weight: 800; letter-spacing: .04em; }
.lp-rule { border: 0; border-top: 1px dashed #000; margin: 13px 0; }
.lp-meta { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 5px 14px; margin: 0; }
.lp-meta dt { font-size: 10px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: #444; padding-top: 1px; }
.lp-meta dd { margin: 0; text-align: right; font-weight: 600; }
.lp-meta dd small { display: block; font-size: 11px; font-weight: 400; color: #444; }
.lp-meta .big { font-size: 15px; font-weight: 800; letter-spacing: .02em; }
.lp-cols, .lp-item { display: grid; grid-template-columns: 3em minmax(0, 1fr) auto; column-gap: 8px; }
.lp-cols { font-size: 10px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: #444; padding-bottom: 5px; border-bottom: 1px solid #000; }
.lp-cols span:last-child, .lp-item .amt { text-align: right; }
.lp-items { list-style: none; margin: 0; padding: 0; }
.lp-item { padding: 7px 0; border-bottom: 1px dotted #000; }
.lp-item:last-child { border-bottom: 0; }
.lp-item .qty { font-weight: 800; }
.lp-item .nm { font-weight: 600; }
.lp-item .nm small { display: block; font-weight: 400; font-size: 11px; color: #444; }
.lp-item .amt { font-weight: 700; white-space: nowrap; }
.lp-sum { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin: 0; }
.lp-sum dd { margin: 0; white-space: nowrap; }
.lp-sum.line { font-size: 13px; font-weight: 600; padding: 2px 0; }
.lp-sum.total { padding: 9px 0; border-top: 2px solid #000; border-bottom: 2px solid #000; margin: 12px 0 8px; font-size: 22px; font-weight: 800; }
.lp-sum.total dt { font-size: 12px; letter-spacing: .18em; text-transform: uppercase; }
.lp[lang="km"] .lp-sum.total dt { letter-spacing: 0; font-size: 14px; }
.lp-sum.change { margin-top: 6px; padding: 7px 10px; border: 2px solid #000; font-size: 17px; font-weight: 800; }
.lp-sum.change dt { font-size: 11px; letter-spacing: .16em; text-transform: uppercase; }
.lp[lang="km"] .lp-sum.change dt { letter-spacing: 0; font-size: 13px; }
.lp-label { font-size: 10px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: #444; margin: 0 0 4px; }
.lp[lang="km"] .lp-label, .lp[lang="km"] .lp-meta dt, .lp[lang="km"] .lp-cols { letter-spacing: 0; font-size: 11px; }
.lp-reason { margin: 0; padding: 2px 0 2px 10px; border-left: 3px solid #000; white-space: pre-wrap; font-size: 12.5px; }
.lp-stamp { margin-top: 12px; padding: 5px 8px; border: 2px solid #000; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; text-align: center; }
.lp-foot { text-align: center; }
.lp-foot .small { font-size: 10px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; }
.lp-foot .thanks { margin-top: 4px; font-size: 15px; font-weight: 800; }
.lp-sign { margin-top: 28px; display: grid; gap: 26px; }
.lp-sign p { margin: 0; padding-top: 4px; border-top: 1px solid #000; text-align: center; font-size: 10px; letter-spacing: .06em; }
/* The site print sheet (index.css) sets every page to A4 with 14 mm margins, and browsers ignore "80mm auto".
   A named page with size auto lets the chosen printer's own paper (the 80 mm roll) decide, with a 4 mm margin. */
.pos-receipt, .pos-void-slip { page: lotus-paper; }
@page lotus-paper { size: auto; margin: 4mm; }
@media print {
  /* Everything but the sheet is hidden (so it still works where :has() is missing), and where :has() exists it is also taken out of the layout:
     otherwise the hidden page keeps its height and a blank second sheet comes out of the printer. */
  body * { visibility: hidden !important; }
  body:not([data-printing]) .pos-receipt, body:not([data-printing]) .pos-receipt *,
  body[data-printing="slip"] .pos-void-slip, body[data-printing="slip"] .pos-void-slip * { visibility: visible !important; }
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  body:not([data-printing]) :not(.pos-receipt):not(.pos-receipt *):not(:has(.pos-receipt)):not(style),
  body[data-printing="slip"] :not(.pos-void-slip):not(.pos-void-slip *):not(:has(.pos-void-slip)):not(style) { display: none !important; }
  body:not([data-printing]) :has(.pos-receipt), body[data-printing="slip"] :has(.pos-void-slip) {
    position: static !important; display: block !important; inset: auto !important; transform: none !important; overflow: visible !important;
    width: auto !important; max-width: none !important; height: auto !important; max-height: none !important;
    margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; box-shadow: none !important; }
  .lp { position: static; width: 72mm; max-width: none; margin: 0; padding: 0 0 6mm; border-radius: 0; box-shadow: none; font-size: 10.5pt; }
  .lp-meta { grid-template-columns: minmax(0, 38%) minmax(0, 1fr); } /* a long label wraps instead of squeezing the value */
  .lp::after { display: none; }
  .lp-logo { height: 20mm; }
  .lp *, .lp-meta dt, .lp-cols, .lp-label, .lp-meta dd small, .lp-item .nm small { color: #000 !important; }
  .lp-item, .lp-sum, .lp-meta, .lp-sign, .lp-reason { break-inside: avoid; }
}`;

export const PaperStyle = () => <style>{CSS}</style>;

// Logo, branch and (for the slip) a boxed title and the void number. The logo is the existing Lotus Cinema mark, inked black for white paper.
export function PaperHead({ branchName, title, number }) {
  return (
    <div className="lp-head">
      <img className="lp-logo" src="/videos/logo-receipt.png" alt="Lotus Cinema" />
      {branchName && <p className="lp-branch">{branchName}</p>}
      {title && <p className="lp-title lp-k">{title}</p>}
      {number && <p className="lp-ref">{number}</p>}
    </div>
  );
}

export const Rule = () => <hr className="lp-rule" />;

// rows: [label, value, sub?, big?]. A long value wraps inside its column.
export function Meta({ rows }) {
  return (
    <dl className="lp-meta">
      {rows.filter(Boolean).map(([label, value, sub, big]) => (
        <React.Fragment key={label}>
          <dt>{label}</dt>
          <dd className={big ? "big" : undefined}>{value}{sub && <small>{sub}</small>}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

// The lines come from the record as sold or refunded: quantity, name (as sold, size included), unit price and line amount.
export function PaperItems({ items, t, isKhmer }) {
  return (
    <>
      <div className="lp-cols"><span>{t("Qty", "ចំនួន")}</span><span>{t("Item", "មុខទំនិញ")}</span><span>{t("Amount", "ទឹកប្រាក់")}</span></div>
      <ul className="lp-items">
        {items.map((i) => {
          const km = isKhmer && i.nameKm; // the size word follows the language of the name that is shown
          return (
          <li key={i.itemId} className="lp-item">
            <span className="qty">{i.quantity}×</span>
            <span className="nm">{itemLabel(km ? i.nameKm : i.name, i.size, !!km)}<small>@ {money(i.unitCents)}</small></span>
            <span className="amt">{money(i.lineCents)}</span>
          </li>
          );
        })}
      </ul>
    </>
  );
}

// A label with its amount on one line (Total, Cash received, Change, Cash refunded). kind: "total" | "change" | "line".
export const Sum = ({ kind = "line", label, value, testId }) => (
  <dl className={`lp-sum ${kind}`}><dt>{label}</dt><dd data-testid={testId}>{value}</dd></dl>
);
