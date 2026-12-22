// Till → Orders: this cashier's sales (the server limits the list to their own), newest first, with a day range, a receipt search and paging.
import React, { useCallback, useEffect, useState } from "react";
import { Ban, Loader2, Receipt } from "lucide-react";
import { PosAPI } from "../../api/client";
import { money, formatShop } from "./posShared";
import { SALE_VOID, canRequestVoid, voidBlockedReason } from "./posVoidShared";
import { RequestVoidDialog } from "./PosVoidDialogs";

const PAGE = 15;
const field = "min-h-11 rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";
const btn = "min-h-11 px-4 rounded-xl text-sm font-semibold border border-white/15 hover:bg-white/5 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

export default function PosOrders({ t, onOpenReceipt, onVoids, onChanged }) {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null); // { total, sales }
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(null); // the sale a void is being requested for
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setError("");
    setData(null);
    try {
      setData(await PosAPI.sales({ q: q.trim(), from, to, limit: PAGE, offset: page * PAGE }));
    } catch (e) {
      setError(e.message);
    }
  }, [q, from, to, page]);
  useEffect(() => {
    load();
  }, [load]);

  // The table's wrapper is `relative` on purpose: its sr-only header cell is absolutely positioned and would otherwise stretch the page on a phone.
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  const change = (set) => (e) => {
    set(e.target.value);
    setPage(0);
  };

  return (
    <section aria-labelledby="orders-title" className="bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="orders-title" className="text-2xl font-bold">{t("Orders", "ប្រវត្តិលក់")} {data && <span className="text-base font-normal text-gray-400">({data.total})</span>}</h2>
        <div className="flex flex-wrap gap-3">
          <label className="text-sm"><span className="sr-only">{t("Search receipt number", "ស្វែងរកលេខបង្កាន់ដៃ")}</span>
            <input type="search" value={q} onChange={change(setQ)} placeholder={t("Receipt number", "លេខបង្កាន់ដៃ")} className={`${field} w-44`} />
          </label>
          <label className="text-sm text-gray-400">{t("From", "ពី")} <input type="date" value={from} onChange={change(setFrom)} className={`${field} ml-1`} /></label>
          <label className="text-sm text-gray-400">{t("To", "ដល់")} <input type="date" value={to} onChange={change(setTo)} className={`${field} ml-1`} /></label>
        </div>
      </div>

      {error ? (
        <div role="alert" className="py-10 text-center">
          <p className="text-red-400">{error}</p>
          <button type="button" onClick={load} className={`${btn} mt-3`}>{t("Try again", "ព្យាយាមម្ដងទៀត")}</button>
        </div>
      ) : !data ? (
        <div className="flex justify-center py-14"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
      ) : data.sales.length === 0 ? (
        <p className="py-14 text-center text-gray-400">{q || from || to ? t("No sales match.", "គ្មានការលក់ត្រូវនឹងការស្វែងរកទេ។") : t("No sales yet.", "មិនទាន់មានការលក់ទេ។")}</p>
      ) : (
        <div className="relative overflow-x-auto mt-5">
          <table className="w-full text-[15px] text-left min-w-[680px]">
            <caption className="sr-only">{t("Sales, newest first", "ការលក់ ថ្មីបំផុតមុន")}</caption>
            <thead className="text-xs uppercase tracking-wide text-gray-400">
              <tr>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Receipt", "បង្កាន់ដៃ")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Time", "ពេលវេលា")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold text-right">{t("Total", "សរុប")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold text-right">{t("Cash", "ប្រាក់ទទួល")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold text-right">{t("Change", "ប្រាក់អាប់")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Status", "ស្ថានភាព")}</th>
                <th scope="col" className="py-3 font-semibold"><span className="sr-only">{t("Action", "សកម្មភាព")}</span></th>
              </tr>
            </thead>
            <tbody>
              {data.sales.map((s) => (
                <tr key={s.saleId} data-sale-id={s.saleId} className="border-t border-white/10">
                  <td className="py-3 pr-3 font-semibold">{s.receiptNo}</td>
                  <td className="py-3 pr-3 text-gray-300">{formatShop(s.createdAt)}</td>
                  <td className="py-3 pr-3 text-right font-semibold">{money(s.totalCents)}</td>
                  <td className="py-3 pr-3 text-right text-gray-300">{money(s.tenderedCents)}</td>
                  <td className="py-3 pr-3 text-right text-gray-300">{money(s.changeCents)}</td>
                  <td className="py-3 pr-3">
                    {SALE_VOID[s.voidStatus] ? (
                      <button type="button" onClick={onVoids} className={`text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${SALE_VOID[s.voidStatus].cls}`} data-testid="sale-void-badge">{t(SALE_VOID[s.voidStatus].en, SALE_VOID[s.voidStatus].km)}</button>
                    ) : <span className="text-gray-500">{t("Paid", "បានបង់")}</span>}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => onOpenReceipt(s.saleId)} className={`${btn} inline-flex items-center gap-2`}>
                      <Receipt className="w-4 h-4" aria-hidden="true" /> {t("Receipt", "បង្កាន់ដៃ")}
                    </button>
                    {s.voidStatus === "NONE" && (
                      <button type="button" onClick={() => setAsking(s)} disabled={!canRequestVoid(s)} title={voidBlockedReason(s, t) || undefined} data-testid="ask-void"
                        className={`${btn} ml-2 inline-flex items-center gap-2`}>
                        <Ban className="w-4 h-4" aria-hidden="true" /> {t("Void", "លុប")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && pages > 1 && (
        <nav aria-label={t("Pages", "ទំព័រ")} className="flex items-center justify-end gap-3 mt-5">
          <button type="button" disabled={page <= 0} onClick={() => setPage(page - 1)} className={btn}>{t("Previous", "មុន")}</button>
          <span className="text-sm text-gray-300">{page + 1} / {pages}</span>
          <button type="button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} className={btn}>{t("Next", "បន្ទាប់")}</button>
        </nav>
      )}
      {note && <p role="status" className="mt-4 text-sm text-emerald-400">{note}</p>}
      {asking && (
        <RequestVoidDialog sale={asking} t={t} onClose={() => setAsking(null)}
          onDone={() => { setAsking(null); setNote(t("Void request sent to a manager.", "បានផ្ញើសំណើលុបទៅអ្នកគ្រប់គ្រង។")); load(); onChanged?.(); }} />
      )}
    </section>
  );
}
