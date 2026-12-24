// POS > Daily close: one Phnom Penh day, read-only. Same numbers as POS > Report (gross, refunds on the day the cash went back, net),
// for one day, with the branch rows and what is outstanding now. Nothing here writes, locks or posts anything.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Info, Loader2 } from "lucide-react";
import { PosAPI } from "../../api/client";
import { money } from "./posShared";
import { voidError } from "./posVoidShared";
import { OPEN_NOTE, READ_ONLY_NOTE, canGoNext, clampDay, dayBanner, openHeading, openLines, shiftDay, shopDayOf, signedMoney } from "./dailyCloseShared";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6";
const field = "min-h-11 rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";
const nav = "min-h-11 min-w-11 flex items-center justify-center rounded-xl border border-white/15 hover:bg-white/5 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";

export const Stat = ({ label, value, sub, tone }) => (
  <div className="rounded-xl border border-white/10 bg-[#0B0E17] p-4">
    <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
    <p className={`text-3xl font-extrabold mt-1 ${tone || ""}`}>{value}</p>
    {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
  </div>
);

export const ReportTable = ({ t, title, head, rows }) => (
  <div className="mt-6">
    <h3 className="font-bold mb-2">{title}</h3>
    {rows.length === 0 ? <p className="text-sm text-gray-400">{t("Nothing in this range.", "គ្មានអ្វីក្នុងចន្លោះនេះទេ។")}</p> : (
      <div className="relative overflow-x-auto">
        <table className="w-full text-[14px] text-left min-w-[520px]">
          <thead className="text-xs uppercase tracking-wide text-gray-400"><tr>{head.map((h, i) => <th key={h} scope="col" className={`py-2 pr-3 font-semibold ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-white/10">{r.map((c, i) => <td key={i} className={`py-2 pr-3 ${i ? "text-right" : "font-semibold"}`}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    )}
  </div>
);

export default function DailyClose({ t, cinemaId }) {
  const today = shopDayOf(); // read each time, so a tab left open past midnight still knows what today is
  const [date, setDate] = useState(today);
  const [rep, setRep] = useState(null);
  const [error, setError] = useState("");
  const latest = useRef(0);
  const load = useCallback(async () => {
    const mine = ++latest.current; // a slow answer for an earlier day must not replace the day now shown
    setError("");
    setRep(null);
    try {
      const r = await PosAPI.dailyClose({ date, cinemaId });
      if (mine === latest.current) setRep(r);
    } catch (e) {
      if (mine === latest.current) setError(voidError(e, t));
    }
  }, [date, cinemaId, t]);
  useEffect(() => { load(); }, [load]);

  const go = (d) => setDate(clampDay(d, shopDayOf()));
  const lines = rep ? openLines(rep.openItems, t, money) : [];
  return (
    <section aria-labelledby="close-title" className={card}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="close-title" className="text-xl font-bold">{t("Daily close report", "របាយការណ៍ចុងថ្ងៃ")}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => go(shiftDay(date, -1))} aria-label={t("Previous day", "ថ្ងៃមុន")} className={nav}><ChevronLeft className="w-5 h-5" aria-hidden="true" /></button>
          <label className="text-sm text-gray-400"><span className="sr-only">{t("Day (Phnom Penh)", "ថ្ងៃ (ភ្នំពេញ)")}</span>
            <input type="date" value={date} max={today} onChange={(e) => go(e.target.value)} className={field} data-testid="close-date" />
          </label>
          <button type="button" onClick={() => go(shiftDay(date, 1))} disabled={!canGoNext(date, today)} aria-label={t("Next day", "ថ្ងៃបន្ទាប់")} className={nav}><ChevronRight className="w-5 h-5" aria-hidden="true" /></button>
          <button type="button" onClick={() => go(today)} disabled={date === today} className={`${nav} px-3 text-sm`}>{t("Today", "ថ្ងៃនេះ")}</button>
        </div>
      </div>

      {error ? (
        <div role="alert" className="py-10 text-center"><p className="text-red-400">{error}</p><button type="button" onClick={load} className={`${nav} mx-auto mt-3 px-4`}>{t("Try again", "ព្យាយាមម្តងទៀត")}</button></div>
      ) : !rep ? (
        <div className="flex justify-center py-14"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
      ) : (
        <>
          <p data-testid="close-banner" className={`mt-4 rounded-xl border px-4 py-3 text-sm ${rep.isToday ? "border-amber-500/30 bg-amber-500/10 text-amber-200" : "border-sky-500/30 bg-sky-500/10 text-sky-200"}`}>
            <strong>{rep.date}</strong> · {dayBanner(rep.isToday, t)}
          </p>
          <div className="grid gap-3 sm:grid-cols-3 mt-4" data-testid="close-cards">
            <Stat label={t("Gross sales", "ការលក់សរុប")} value={money(rep.grossCents)} sub={t(`${rep.salesCount} sales`, `${rep.salesCount} ការលក់`)} />
            <Stat label={t("Completed refunds", "ការសងប្រាក់ដែលបានបញ្ចប់")} value={`− ${money(rep.voidCents)}`} tone="text-red-300"
              sub={t(`${rep.voidCount} refunds, counted on the day the cash went back`, `ការសងប្រាក់ ${rep.voidCount} រាប់នៅថ្ងៃដែលប្រាក់ត្រូវបានសង`)} />
            <Stat label={t("Net POS revenue", "ចំណូលសុទ្ធ POS")} value={signedMoney(rep.netCents)} tone={rep.netCents < 0 ? "text-red-300" : "text-emerald-300"} sub={t("gross minus completed refunds", "ការលក់សរុប ដកការសងប្រាក់")} />
          </div>
          {rep.voids?.ofEarlierSales?.count > 0 && (
            <p className="mt-3 text-sm text-gray-300">{t(`Of the refunds, ${rep.voids.ofEarlierSales.count} (${money(rep.voids.ofEarlierSales.cents)}) were for sales made on earlier days.`, `ក្នុងចំណោមការសងប្រាក់ ${rep.voids.ofEarlierSales.count} (${money(rep.voids.ofEarlierSales.cents)}) សម្រាប់ការលក់នៅថ្ងៃមុនៗ។`)}</p>
          )}
          {rep.byCinema && (
            <ReportTable t={t} title={t("By branch", "តាមសាខា")} head={[t("Branch", "សាខា"), t("Sales", "ការលក់"), t("Gross", "សរុប"), t("Refunds", "ការសង"), t("Net", "សុទ្ធ")]}
              rows={rep.byCinema.map((c) => [c.name, c.salesCount, money(c.grossCents), `− ${money(c.voidCents)}`, signedMoney(c.netCents)])} />
          )}
          <div className="mt-6 rounded-xl border border-white/10 bg-[#0B0E17] p-4" data-testid="close-open">
            <h3 className="font-bold text-sm">{openHeading(rep.openItems, t)}</h3>
            {lines.length === 0 ? <p className="text-sm text-gray-400 mt-2">{t("Nothing outstanding.", "គ្មានអ្វីនៅសល់ទេ។")}</p> : <ul className="mt-2 space-y-1 text-sm text-gray-200 list-disc pl-5">{lines.map((l) => <li key={l}>{l}</li>)}</ul>}
            <p className="text-xs text-gray-500 mt-2">{t(OPEN_NOTE[0], OPEN_NOTE[1])}</p>
          </div>
          <p className="mt-4 flex gap-2 text-xs text-gray-400"><Info className="w-4 h-4 flex-none mt-px" aria-hidden="true" />{t(READ_ONLY_NOTE[0], READ_ONLY_NOTE[1])}</p>
        </>
      )}
    </section>
  );
}
