// The void slip: the record of one refund, on 80 mm paper. It shows the original receipt and the refund side by side in time:
// who asked and why, who approved, who handed the cash back and when, and (if it changed hands) who reassigned it.
// Names and amounts come from the void itself, never from today's menu or users. While printing, everything else is hidden.
import React from "react";
import { money, formatShop, itemLabel } from "./posShared";

// The receipt component hides itself while a slip prints (body[data-printing]); a slip dialog sets that on the body.
const PRINT_CSS = `
@media print {
  body[data-printing="slip"] * { visibility: hidden !important; }
  body[data-printing="slip"] .pos-void-slip, body[data-printing="slip"] .pos-void-slip * { visibility: visible !important; }
  body[data-printing="slip"] .pos-void-slip { position: absolute; left: 0; top: 0; width: 72mm; box-shadow: none !important; border-radius: 0 !important; }
}`;

export default function PosVoidSlip({ slip, t, isKhmer }) {
  const row = "flex justify-between gap-3";
  const name = (p) => (p && p.name) || "";
  return (
    <>
      <style>{PRINT_CSS}</style>
      <article className="pos-void-slip bg-white text-black rounded-xl shadow-xl p-5 w-full max-w-[340px] mx-auto text-[13px] leading-snug" lang={isKhmer ? "km" : "en"}
        aria-label={t(`Void slip ${slip.voidReceiptNo}`, `ប័ណ្ណលុប ${slip.voidReceiptNo}`)} data-testid="void-slip">
        <header className="text-center border-b border-dashed border-black/40 pb-3">
          <p className="text-lg font-bold tracking-wide">Lotus Cinema</p>
          {slip.branchName && <p>{slip.branchName}</p>}
          <p className="mt-1 text-base font-extrabold tracking-wider">{t("VOID SLIP", "ប័ណ្ណលុបការលក់")}</p>
          <p className="font-semibold">{slip.voidReceiptNo}</p>
          <p>{formatShop(slip.refundedAt)}</p>
        </header>

        <dl className="py-3 space-y-1 border-b border-dashed border-black/40">
          <div className={row}><dt>{t("Original receipt", "បង្កាន់ដៃដើម")}</dt><dd className="font-semibold">{slip.saleReceiptNo}</dd></div>
          <div className={row}><dt>{t("Sold", "បានលក់")}</dt><dd>{formatShop(slip.saleAt)}</dd></div>
          <div className={row}><dt>{t("Cashier", "អ្នកគិតលុយ")}</dt><dd>{slip.cashier}</dd></div>
        </dl>

        <ul className="py-3 space-y-2 border-b border-dashed border-black/40">
          {slip.items.map((i) => (
            <li key={i.itemId}>
              <p className="font-semibold break-words">{itemLabel(isKhmer && i.nameKm ? i.nameKm : i.name, i.size)}</p>
              <p className={row}><span>{i.quantity} × {money(i.unitCents)}</span><span>{money(i.lineCents)}</span></p>
            </li>
          ))}
        </ul>

        <div className={`${row} py-3 text-base font-extrabold border-b border-dashed border-black/40`}>
          <span>{t("CASH REFUNDED", "ប្រាក់សងវិញ")}</span><span data-testid="slip-refund">{money(slip.refundCents)}</span>
        </div>

        <dl className="py-3 space-y-1 border-b border-dashed border-black/40">
          <div><dt className="font-semibold">{t("Reason", "មូលហេតុ")}</dt><dd className="break-words">{slip.reason}</dd></div>
          <div className={row}><dt>{t("Asked by", "អ្នកស្នើ")}</dt><dd className="text-right">{name(slip.requestedBy)}<br /><span className="text-black/60">{formatShop(slip.requestedAt)}</span></dd></div>
          <div className={row}><dt>{t("Approved by", "អ្នកយល់ព្រម")}</dt><dd className="text-right">{name(slip.approvedBy)}<br /><span className="text-black/60">{formatShop(slip.approvedAt)}</span></dd></div>
          {slip.reassigned && (
            <div className={row}><dt>{t("Handed over by", "ប្ដូរអ្នកទទួលខុសត្រូវដោយ")}</dt><dd className="text-right">{slip.reassigned.by}<br /><span className="text-black/60">{formatShop(slip.reassigned.at)}</span></dd></div>
          )}
          <div className={row}><dt>{t("Cash returned by", "អ្នកសងប្រាក់")}</dt><dd className="text-right">{name(slip.refundedBy)}<br /><span className="text-black/60">{formatShop(slip.refundedAt)}</span></dd></div>
        </dl>

        <footer className="pt-6 space-y-6">
          <p className="border-t border-black/70 pt-1 text-center text-[11px]">{t("Customer signature (optional)", "ហត្ថលេខាអតិថិជន (ជម្រើស)")}</p>
          <p className="border-t border-black/70 pt-1 text-center text-[11px]">{t("Cashier signature", "ហត្ថលេខាអ្នកគិតលុយ")}</p>
        </footer>
      </article>
    </>
  );
}
