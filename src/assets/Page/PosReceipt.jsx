// A receipt exactly as sold: the names and prices come from the sale itself (copied when it was made), never from today's menu.
// The same component is the preview on screen and the page that prints: while printing, everything else is hidden (see PosPaper).
import React from "react";
import { money, formatShop } from "./posShared";
import { Meta, PaperHead, PaperItems, PaperStyle, Rule, Sum } from "./PosPaper";

export default function PosReceipt({ sale, t, isKhmer }) {
  return (
    <>
      <PaperStyle />
      <article className="lp pos-receipt" lang={isKhmer ? "km" : "en"} aria-label={t(`Receipt ${sale.receiptNo}`, `បង្កាន់ដៃ ${sale.receiptNo}`)}>
        <PaperHead branchName={sale.branchName} number={sale.receiptNo} />
        <Rule />
        <Meta rows={[
          [t("Date", "កាលបរិច្ឆេទ"), formatShop(sale.createdAt)],
          [t("Cashier", "អ្នកគិតលុយ"), sale.cashier],
        ]} />
        {sale.void && <p className="lp-stamp lp-k">{t("VOIDED", "បានលុប")} · {sale.void.voidReceiptNo}</p>}
        <Rule />
        <PaperItems items={sale.items} t={t} isKhmer={isKhmer} />
        <Sum kind="total" label={t("Total", "សរុប")} value={money(sale.totalCents)} />
        <Sum label={t("Cash received", "ប្រាក់ទទួល")} value={money(sale.tenderedCents)} />
        <Sum kind="change" label={t("Change", "ប្រាក់អាប់")} value={money(sale.changeCents)} />
        <Rule />
        <div className="lp-foot"> {/* not <footer>: the site print sheet hides every footer element */}
          <p className="small lp-k">{t("Paid in cash (USD)", "បង់ជាសាច់ប្រាក់ (USD)")}</p>
          <p className="thanks">{t("Thank you!", "សូមអរគុណ!")}</p>
        </div>
      </article>
    </>
  );
}
