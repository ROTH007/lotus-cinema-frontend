// Till → Receipts: pick one of this cashier's recent sales, preview the receipt as sold, and print it again.
import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { PosAPI } from "../../api/client";
import { money, formatShop, printReceipt } from "./posShared";
import PosReceipt from "./PosReceipt";

const field = "min-h-11 w-full rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";
const btn = "min-h-11 px-4 rounded-xl text-sm font-semibold border border-white/15 hover:bg-white/5 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

export default function PosReceipts({ t, isKhmer, selectedId, onSelect }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState(null);
  const [listError, setListError] = useState("");
  const [sale, setSale] = useState(null);
  const [saleError, setSaleError] = useState("");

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
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) return setSale(null);
    let live = true;
    setSale(null);
    setSaleError("");
    PosAPI.sale(selectedId).then((r) => live && setSale(r.sale)).catch((e) => live && setSaleError(e.message));
    return () => {
      live = false;
    };
  }, [selectedId]);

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
                  <span className="block text-xs text-gray-400">{formatShop(s.createdAt)}</span>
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
          <PosReceipt sale={sale} t={t} isKhmer={isKhmer} />
        )}
      </section>
    </div>
  );
}
