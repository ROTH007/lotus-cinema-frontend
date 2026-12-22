// Till → Receipts: pick one of this cashier's recent sales, preview the receipt as sold, and print it again.
import React, { useCallback, useEffect, useState } from "react";
import { Ban, Loader2, Printer } from "lucide-react";
import { PosAPI } from "../../api/client";
import { money, formatShop, printReceipt } from "./posShared";
import { SALE_VOID, canRequestVoid, voidBlockedReason } from "./posVoidShared";
import PosReceipt from "./PosReceipt";
import { RequestVoidDialog, SlipDialog } from "./PosVoidDialogs";

const field = "min-h-11 w-full rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";
const btn = "min-h-11 px-4 rounded-xl text-sm font-semibold border border-white/15 hover:bg-white/5 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

export default function PosReceipts({ t, isKhmer, selectedId, onSelect, onVoids, onChanged }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState(null);
  const [listError, setListError] = useState("");
  const [sale, setSale] = useState(null);
  const [saleError, setSaleError] = useState("");
  const [asking, setAsking] = useState(false);
  const [slip, setSlip] = useState(false);
  const [version, setVersion] = useState(0); // bumped after a void request so the list and the preview reload

  const loadList = useCallback(async () => {
    setListError("");
    setList(null);
    try {
      setList((await PosAPI.sales({ q: q.trim(), limit: 30 })).sales);
    } catch (e) {
      setListError(e.message);
    }
  }, [q]);
  useEffect(() => {
    loadList();
  }, [loadList, version]);

  useEffect(() => {
    if (!selectedId) return setSale(null);
    let live = true;
    setSale(null);
    setSaleError("");
    PosAPI.sale(selectedId).then((r) => live && setSale(r.sale)).catch((e) => live && setSaleError(e.message));
    return () => {
      live = false;
    };
  }, [selectedId, version]);

  return (
    <div className="grid lg:grid-cols-[minmax(280px,380px)_1fr] gap-6">
      <section aria-labelledby="receipts-title" className="bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6">
        <h2 id="receipts-title" className="text-2xl font-bold">{t("Receipts", "បង្កាន់ដៃ")}</h2>
        <label className="block mt-4"><span className="sr-only">{t("Search receipt number", "ស្វែងរកលេខបង្កាន់ដៃ")}</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Receipt number", "លេខបង្កាន់ដៃ")} className={field} />
        </label>
        {listError ? (
          <div role="alert" className="py-8 text-center"><p className="text-red-400">{listError}</p><button type="button" onClick={loadList} className={`${btn} mt-3`}>{t("Try again", "ព្យាយាមម្ដងទៀត")}</button></div>
        ) : !list ? (
          <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
        ) : list.length === 0 ? (
          <p className="py-10 text-center text-gray-400">{q ? t("No receipt matches.", "គ្មានបង្កាន់ដៃត្រូវនឹងការស្វែងរកទេ។") : t("No receipts yet.", "មិនទាន់មានបង្កាន់ដៃទេ។")}</p>
        ) : (
          <ul className="mt-4 space-y-2 max-h-[60vh] overflow-y-auto">
            {list.map((s) => (
              <li key={s.saleId}>
                <button type="button" onClick={() => onSelect(s.saleId)} aria-current={selectedId === s.saleId ? "true" : undefined}
                  className={`w-full text-left min-h-14 px-4 py-2 rounded-xl border focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 ${selectedId === s.saleId ? "border-red-500/60 bg-red-600/10" : "border-white/10 hover:bg-white/5"}`}>
                  <span className="flex justify-between gap-3 font-semibold"><span>{s.receiptNo}</span><span>{money(s.totalCents)}</span></span>
                  <span className="flex justify-between gap-2 text-xs text-gray-400"><span>{formatShop(s.createdAt)}</span>
                    {SALE_VOID[s.voidStatus] && <span className={`font-bold uppercase px-1.5 rounded-full border ${SALE_VOID[s.voidStatus].cls}`}>{t(SALE_VOID[s.voidStatus].en, SALE_VOID[s.voidStatus].km)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="preview-title" className="bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 id="preview-title" className="text-xl font-bold">{t("Receipt preview", "មើលបង្កាន់ដៃជាមុន")}</h2>
          <button type="button" onClick={printReceipt} disabled={!sale} className="min-h-11 px-4 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-2 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            <Printer className="w-4 h-4" aria-hidden="true" /> {t("Print again", "បោះពុម្ពម្ដងទៀត")}
          </button>
        </div>
        {saleError ? (
          <p role="alert" className="py-10 text-center text-red-400">{saleError}</p>
        ) : !selectedId ? (
          <p className="py-14 text-center text-gray-400">{t("Choose a receipt to preview it.", "ជ្រើសរើសបង្កាន់ដៃដើម្បីមើល។")}</p>
        ) : !sale ? (
          <div className="flex justify-center py-14"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
        ) : (
          <>
            {SALE_VOID[sale.voidStatus] && (
              <div className={`mb-4 rounded-xl border p-3 text-sm ${SALE_VOID[sale.voidStatus].cls}`} data-testid="receipt-void-banner">
                <p className="font-bold">{t(SALE_VOID[sale.voidStatus].en, SALE_VOID[sale.voidStatus].km)}</p>
                {sale.voidStatus === "VOIDED" && sale.void && <p>{t("Refunded", "បានសងវិញ")} {money(sale.void.refundCents)} · {formatShop(sale.void.refundedAt)} · {sale.void.voidReceiptNo}</p>}
                {sale.voidRequest && sale.voidStatus !== "VOIDED" && <p className="break-words">“{sale.voidRequest.reason}”</p>}
                <div className="flex flex-wrap gap-2 mt-2">
                  {sale.voidStatus === "VOIDED" && sale.void && <button type="button" onClick={() => setSlip(true)} className={`${btn} inline-flex items-center gap-2`} data-testid="open-slip"><Printer className="w-4 h-4" aria-hidden="true" /> {t("Void slip", "ប័ណ្ណលុប")}</button>}
                  {sale.voidStatus !== "VOIDED" && <button type="button" onClick={onVoids} className={btn}>{t("Open Voids", "បើកផ្នែកលុប")}</button>}
                </div>
              </div>
            )}
            {sale.voidStatus === "NONE" && (
              <button type="button" onClick={() => setAsking(true)} disabled={!canRequestVoid(sale)} title={voidBlockedReason(sale, t) || undefined} data-testid="receipt-ask-void"
                className={`${btn} mb-4 inline-flex items-center gap-2`}><Ban className="w-4 h-4" aria-hidden="true" /> {t("Request void", "ស្នើលុប")}</button>
            )}
            <PosReceipt sale={sale} t={t} isKhmer={isKhmer} />
          </>
        )}
      </section>
      {asking && sale && <RequestVoidDialog sale={sale} t={t} onClose={() => setAsking(false)} onDone={() => { setAsking(false); setVersion((v) => v + 1); onChanged?.(); }} />}
      {slip && sale && sale.void && <SlipDialog slip={sale.void} t={t} isKhmer={isKhmer} onClose={() => setSlip(false)} />}
    </div>
  );
}
