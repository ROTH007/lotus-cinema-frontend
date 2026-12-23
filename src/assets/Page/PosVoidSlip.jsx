// The void slip: the record of one refund, on 80 mm paper, in the same visual identity as the receipt (see PosPaper).
// It shows the original receipt and the refund: who asked and why, who approved, who handed the cash back and when,
// and (if it changed hands) who reassigned it. Names and amounts come from the void itself, never from today's menu or users.
import React from "react";
import { money, formatShop } from "./posShared";
import { Meta, PaperHead, PaperItems, PaperStyle, Rule, Sum } from "./PosPaper";

export default function PosVoidSlip({ slip, t, isKhmer }) {
  const name = (p) => (p && p.name) || "";
  return (
    <>
      <PaperStyle />
      <article className="lp pos-void-slip" lang={isKhmer ? "km" : "en"} data-testid="void-slip"
        aria-label={t(`Void slip ${slip.voidReceiptNo}`, `ប័ណ្ណលុប ${slip.voidReceiptNo}`)}>
        <PaperHead branchName={slip.branchName} title={t("Void slip", "ប័ណ្ណលុបការលក់")} number={slip.voidReceiptNo} />
        <Rule />
        <Meta rows={[
          [t("Refunded", "ថ្ងៃសង"), formatShop(slip.refundedAt)],
          [t("Original receipt", "បង្កាន់ដៃដើម"), slip.saleReceiptNo],
          [t("Sold", "បានលក់"), formatShop(slip.saleAt)],
          [t("Cashier", "អ្នកគិតលុយ"), slip.cashier],
        ]} />
        <Rule />
        <PaperItems items={slip.items} t={t} isKhmer={isKhmer} />
        <Sum kind="total" label={t("Cash refunded", "ប្រាក់សងវិញ")} value={money(slip.refundCents)} testId="slip-refund" />
        <Rule />
        <p className="lp-label">{t("Reason", "មូលហេតុ")}</p>
        <p className="lp-reason">{slip.reason}</p>
        <Rule />
        <Meta rows={[
          [t("Asked by", "អ្នកស្នើ"), name(slip.requestedBy), formatShop(slip.requestedAt)],
          [t("Approved by", "អ្នកយល់ព្រម"), name(slip.approvedBy), formatShop(slip.approvedAt)],
          slip.reassigned && [t("Handed over by", "ប្ដូរអ្នកទទួលខុសត្រូវដោយ"), slip.reassigned.by, formatShop(slip.reassigned.at)],
          [t("Cash returned by", "អ្នកសងប្រាក់"), name(slip.refundedBy), formatShop(slip.refundedAt)],
        ]} />
        <div className="lp-sign">
          <p>{t("Customer signature (optional)", "ហត្ថលេខាអតិថិជន (ជម្រើស)")}</p>
          <p>{t("Cashier signature", "ហត្ថលេខាអ្នកគិតលុយ")}</p>
        </div>
      </article>
    </>
  );
}
