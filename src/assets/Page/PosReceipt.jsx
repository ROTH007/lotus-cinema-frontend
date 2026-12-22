// A receipt exactly as sold: the names and prices come from the sale itself (copied when it was made), never from today's menu.
// The same component is the preview on screen and the page that prints: while printing, everything else is hidden.
import React from "react";
import { money, formatShop, itemLabel } from "./posShared";

const PRINT_CSS = `
@page { size: 80mm auto; margin: 4mm; }
@media print {
  body * { visibility: hidden !important; }
  .pos-receipt, .pos-receipt * { visibility: visible !important; }
  .pos-receipt { position: absolute; left: 0; top: 0; width: 72mm; box-shadow: none !important; border-radius: 0 !important; }
  body[data-printing] .pos-receipt, body[data-printing] .pos-receipt * { visibility: hidden !important; } /* a void slip is printing */
}`;

export default function PosReceipt({ sale, t, isKhmer }) {
  const row = "flex justify-between gap-3";
  return (
    <>
      <style>{PRINT_CSS}</style>
      <article className="pos-receipt bg-white text-black rounded-xl shadow-xl p-5 w-full max-w-[340px] mx-auto text-[13px] leading-snug" lang={isKhmer ? "km" : "en"} aria-label={t(`Receipt ${sale.receiptNo}`, `បង្កាន់ដៃ ${sale.receiptNo}`)}>
        <header className="text-center border-b border-dashed border-black/40 pb-3">
          <p className="text-lg font-bold tracking-wide">Lotus Cinema</p>
          {sale.branchName && <p>{sale.branchName}</p>}
          <p className="mt-1 font-semibold">{t("Receipt", "បង្កាន់ដៃ")} {sale.receiptNo}</p>
          <p>{formatShop(sale.createdAt)}</p>
          <p>{t("Cashier", "អ្នកគិតលុយ")}: {sale.cashier}</p>
          {sale.void && <p className="mt-2 border border-black px-2 py-1 font-bold">{t("VOIDED", "បានលុប")} · {sale.void.voidReceiptNo}</p>}
        </header>

        <ul className="py-3 space-y-2 border-b border-dashed border-black/40">
          {sale.items.map((i) => (
            <li key={i.itemId}>
              <p className="font-semibold break-words">{itemLabel(isKhmer && i.nameKm ? i.nameKm : i.name, i.size)}</p>
              <p className={row}>
                <span>{i.quantity} × {money(i.unitCents)}</span>
                <span>{money(i.lineCents)}</span>
              </p>
            </li>
          ))}
        </ul>

        <dl className="py-3 space-y-1 border-b border-dashed border-black/40">
          <div className={`${row} text-base font-bold`}><dt>{t("Total", "សរុប")}</dt><dd>{money(sale.totalCents)}</dd></div>
          <div className={row}><dt>{t("Cash received", "ប្រាក់ទទួល")}</dt><dd>{money(sale.tenderedCents)}</dd></div>
          <div className={row}><dt>{t("Change", "ប្រាក់អាប់")}</dt><dd>{money(sale.changeCents)}</dd></div>
        </dl>

        <footer className="text-center pt-3">
          <p>{t("Paid in cash (USD)", "បង់ជាសាច់ប្រាក់ (USD)")}</p>
          <p className="font-semibold mt-1">{t("Thank you!", "សូមអរគុណ!")}</p>
        </footer>
      </article>
    </>
  );
}
