// POS for approvers: the void queue, its history, all sales and the report. One screen, used by a Manager (their own cinema, or all
// for a head manager) and by the Superadmin (all cinemas). The server limits every list to what the signed-in role may see; the
// cinema picker only appears for someone who is not limited to one cinema.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRightLeft, Check, Loader2, Printer, RefreshCw, Undo2, X, XCircle } from "lucide-react";
import { AuthAPI, BranchesAPI, PosAPI } from "../../api/client";
import { cinemaOptions } from "./closureShared";
import { money, formatShop } from "./posShared";
import { REQUEST_STATUS, SALE_VOID, approverActions, sortQueue, timeLeft, voidError, when } from "./posVoidShared";
import { Modal, NoteDialog, ReassignDialog, SlipDialog, btnGhost, btnRed } from "./PosVoidDialogs";
import { RequestBadge } from "./PosVoids";
import PosReceipt from "./PosReceipt";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6";
const field = "min-h-11 rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";
const SUBS = [
  { key: "queue", en: "Approval queue", km: "ជួរអនុម័ត" },
  { key: "history", en: "Void history", km: "ប្រវត្តិលុប" },
  { key: "sales", en: "Sales", km: "ការលក់" },
  { key: "report", en: "Report", km: "របាយការណ៍" },
];
const HISTORY_STATUS = ["COMPLETED", "REJECTED", "CANCELLED", "REVOKED", "EXPIRED", "WITHDRAWN"];
const PAGE = 15;

const Spinner = ({ t }) => <div className="flex justify-center py-14"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>;
const Empty = ({ children }) => <p className="py-12 text-center text-gray-400">{children}</p>;
const Failed = ({ text, onRetry, t }) => (
  <div role="alert" className="py-10 text-center"><p className="text-red-400">{text}</p><button type="button" onClick={onRetry} className={`${btnGhost} mt-3`}>{t("Try again", "ព្យាយាមម្ដងទៀត")}</button></div>
);
const Pager = ({ page, pages, onPage, t }) => pages > 1 && (
  <nav aria-label={t("Pages", "ទំព័រ")} className="flex items-center justify-end gap-3 mt-5">
    <button type="button" disabled={page <= 0} onClick={() => onPage(page - 1)} className={btnGhost}>{t("Previous", "មុន")}</button>
    <span className="text-sm text-gray-300">{page + 1} / {pages}</span>
    <button type="button" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)} className={btnGhost}>{t("Next", "បន្ទាប់")}</button>
  </nav>
);

/* ---------------- queue ---------------- */

function Queue({ t, cinemaId, label, onAct }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      setRows(sortQueue((await PosAPI.voidRequests({ status: "PENDING,APPROVED", cinemaId, limit: 100 })).requests));
    } catch (e) {
      setError(voidError(e, t));
      setRows((r) => r || []);
    }
  }, [cinemaId, t]);
  useEffect(() => {
    load();
    const id = setInterval(() => document.visibilityState === "visible" && load(), 30000);
    return () => clearInterval(id);
  }, [load]);
  // `act` opens a dialog; when it ends the list is read again
  const act = (kind, request) => onAct(kind, request, load);

  return (
    <section aria-labelledby="queue-title" className={card}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="queue-title" className="text-xl font-bold">{t("Waiting for you", "កំពុងរង់ចាំអ្នក")} {rows && <span className="text-base font-normal text-gray-400">({rows.length})</span>}</h2>
        <button type="button" onClick={load} aria-label={t("Refresh", "ផ្ទុកឡើងវិញ")} className={`${btnGhost} px-3`}><RefreshCw className="w-4 h-4" aria-hidden="true" /></button>
      </div>
      {error ? <Failed text={error} onRetry={load} t={t} /> : !rows ? <Spinner t={t} /> : rows.length === 0 ? (
        <Empty>{t("No void is waiting for a decision or a refund.", "គ្មានការលុបណាកំពុងរង់ចាំការសម្រេច ឬការសងប្រាក់ទេ។")}</Empty>
      ) : (
        <ul className="mt-4 grid gap-3 lg:grid-cols-2">
          {rows.map((r) => {
            const a = approverActions(r);
            return (
              <li key={r.id} data-request-id={r.id} data-status={r.status} className={`rounded-xl border p-4 ${r.status === "PENDING" ? "border-amber-500/40 bg-amber-500/5" : "border-emerald-500/30 bg-emerald-500/5"}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-lg">{r.receiptNo} <span className="font-semibold text-gray-300">· {money(r.totalCents)}</span></p>
                    <p className="text-xs text-gray-400">{label(r.cinemaId)}{label(r.cinemaId) ? " · " : ""}{t("asked by", "ស្នើដោយ")} {r.requestedBy.name} · {when(r.createdAt)}</p>
                  </div>
                  <RequestBadge status={r.status} t={t} />
                </div>
                <p className="mt-2 break-words">“{r.reason}”</p>
                {r.status === "APPROVED" && (
                  <p className="mt-2 text-sm text-emerald-200">
                    {t("Approved by", "យល់ព្រមដោយ")} {r.decidedBy?.name} · {timeLeft(r.approvalExpiresAt, Date.now(), t)} · {t("cash to be returned by", "ប្រាក់ត្រូវសងដោយ")} <b>{r.refunder.name}</b>
                    {r.assignedBy && <span className="text-sky-200"> ({t("handed over by", "ប្ដូរដោយ")} {r.assignedBy.name})</span>}
                  </p>
                )}
                {a.stranded && (
                  <p className="mt-2 text-sm text-amber-200 flex items-start gap-2"><AlertTriangle className="w-4 h-4 mt-0.5 flex-none" aria-hidden="true" />
                    {t("The cashier who asked is no longer a POS staff member here. Nobody can finish this request.", "អ្នកគិតលុយដែលបានស្នើលែងជាបុគ្គលិកម៉ាស៊ីនលក់នៅទីនេះហើយ។ គ្មាននរណាអាចបញ្ចប់សំណើនេះបានទេ។")}</p>
                )}
                {a.onHold && (
                  <p className="mt-2 text-sm text-amber-200 flex items-start gap-2" data-testid="on-hold"><AlertTriangle className="w-4 h-4 mt-0.5 flex-none" aria-hidden="true" />
                    {r.status === "PENDING"
                      ? t("The cashier's account is suspended or deactivated, so this cannot be approved. Reject it, or wait until the account is active again.", "គណនីអ្នកគិតលុយត្រូវបានផ្អាក ឬបិទ ដូច្នេះមិនអាចយល់ព្រមបានទេ។ សូមបដិសេធ ឬរង់ចាំរហូតដល់គណនីសកម្មវិញ។")
                      : t("The cashier holding this refund is suspended or deactivated. Hand it to an active cashier, or withdraw the approval.", "អ្នកគិតលុយដែលកាន់ការសងប្រាក់នេះត្រូវបានផ្អាក ឬបិទគណនី។ សូមប្ដូរទៅអ្នកគិតលុយសកម្ម ឬដកការយល់ព្រមវិញ។")}
                  </p>
                )}
                {a.holderGone && !a.stranded && !a.onHold && (
                  <p className="mt-2 text-sm text-amber-200 flex items-start gap-2"><AlertTriangle className="w-4 h-4 mt-0.5 flex-none" aria-hidden="true" />
                    {t("The cashier holding this refund is no longer here. Hand it to another cashier.", "អ្នកគិតលុយដែលកាន់ការសងប្រាក់នេះលែងនៅទីនេះហើយ។ សូមប្ដូរទៅអ្នកគិតលុយផ្សេង។")}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-3">
                  {a.approve && <button type="button" onClick={() => act("approve", r)} className="min-h-11 px-4 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 inline-flex items-center gap-2" data-testid="act-approve"><Check className="w-4 h-4" aria-hidden="true" /> {t("Approve", "យល់ព្រម")}</button>}
                  {a.reject && <button type="button" onClick={() => act("reject", r)} className={`${btnRed} bg-transparent border border-red-500/60 text-red-300 hover:bg-red-600/20`} data-testid="act-reject"><X className="w-4 h-4" aria-hidden="true" /> {t("Reject", "បដិសេធ")}</button>}
                  {a.reassign && <button type="button" onClick={() => onAct("reassign", r, load)} className={`${btnGhost} inline-flex items-center gap-2`} data-testid="act-reassign"><ArrowRightLeft className="w-4 h-4" aria-hidden="true" /> {t("Hand to another cashier", "ប្ដូរអ្នកសងប្រាក់")}</button>}
                  {a.revoke && <button type="button" onClick={() => act("revoke", r)} className={`${btnGhost} inline-flex items-center gap-2`} data-testid="act-revoke"><Undo2 className="w-4 h-4" aria-hidden="true" /> {t("Withdraw approval", "ដកការយល់ព្រម")}</button>}
                  {a.withdraw && <button type="button" onClick={() => act("withdraw", r)} className={`${btnGhost} inline-flex items-center gap-2 border-amber-500/50 text-amber-200`} data-testid="act-withdraw"><XCircle className="w-4 h-4" aria-hidden="true" /> {t("Close request", "បិទសំណើ")}</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ---------------- history ---------------- */

function History({ t, cinemaId, label, onSlip }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    setData(null);
    try {
      setData(await PosAPI.voidRequests({ status: status || HISTORY_STATUS.join(","), cinemaId, limit: PAGE, offset: page * PAGE }));
    } catch (e) {
      setError(voidError(e, t));
    }
  }, [status, cinemaId, page, t]);
  useEffect(() => { load(); }, [load]);
  return (
    <section aria-labelledby="hist-title" className={card}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="hist-title" className="text-xl font-bold">{t("Void history", "ប្រវត្តិលុប")} {data && <span className="text-base font-normal text-gray-400">({data.total})</span>}</h2>
        <label className="text-sm text-gray-400">{t("Result", "លទ្ធផល")}{" "}
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} className={`${field} ml-1`}>
            <option value="">{t("All finished", "ទាំងអស់ដែលបានបញ្ចប់")}</option>
            {HISTORY_STATUS.map((s) => <option key={s} value={s}>{t(REQUEST_STATUS[s].en, REQUEST_STATUS[s].km)}</option>)}
          </select>
        </label>
      </div>
      {error ? <Failed text={error} onRetry={load} t={t} /> : !data ? <Spinner t={t} /> : data.requests.length === 0 ? <Empty>{t("Nothing here yet.", "មិនទាន់មានអ្វីទេ។")}</Empty> : (
        <div className="relative overflow-x-auto mt-4">
          <table className="w-full text-[15px] text-left min-w-[760px]">
            <caption className="sr-only">{t("Finished void requests", "សំណើលុបដែលបានបញ្ចប់")}</caption>
            <thead className="text-xs uppercase tracking-wide text-gray-400">
              <tr>
                {[["Receipt", "បង្កាន់ដៃ"], ["Cinema", "រោងភាពយន្ត"], ["Asked by", "ស្នើដោយ"], ["Reason", "មូលហេតុ"], ["Result", "លទ្ធផល"], ["Decided by", "សម្រេចដោយ"], ["Refund", "សងប្រាក់"]].map(([en, km]) => (
                  <th key={en} scope="col" className="py-3 pr-3 font-semibold">{t(en, km)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.requests.map((r) => (
                <tr key={r.id} data-request-id={r.id} className="border-t border-white/10 align-top">
                  <td className="py-3 pr-3 font-semibold">{r.receiptNo}<br /><span className="text-xs font-normal text-gray-400">{money(r.totalCents)}</span></td>
                  <td className="py-3 pr-3 text-gray-300">{label(r.cinemaId)}</td>
                  <td className="py-3 pr-3">{r.requestedBy.name}<br /><span className="text-xs text-gray-400">{when(r.createdAt)}</span></td>
                  <td className="py-3 pr-3 max-w-[260px] break-words text-gray-300">{r.reason}{(r.decisionNote || r.closedNote) && <><br /><span className="text-xs text-amber-200">{r.decisionNote || r.closedNote}</span></>}</td>
                  <td className="py-3 pr-3"><RequestBadge status={r.status} t={t} /></td>
                  <td className="py-3 pr-3">{(r.closedBy || r.decidedBy)?.name || "—"}<br /><span className="text-xs text-gray-400">{when(r.closedAt || r.decidedAt)}</span></td>
                  <td className="py-3">
                    {r.status === "COMPLETED" && r.voidId ? (
                      <button type="button" onClick={() => onSlip(r.voidId)} className={`${btnGhost} inline-flex items-center gap-2`}><Printer className="w-4 h-4" aria-hidden="true" /> {r.voidReceiptNo}</button>
                    ) : <span className="text-gray-600">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={page} pages={Math.max(1, Math.ceil(data.total / PAGE))} onPage={setPage} t={t} />}
    </section>
  );
}

/* ---------------- sales ---------------- */

function Sales({ t, isKhmer, cinemaId, label, onSlip }) {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [voidStatus, setVoidStatus] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null); // a sale with its lines
  const load = useCallback(async () => {
    setError("");
    setData(null);
    try {
      setData(await PosAPI.sales({ q: q.trim(), from, to, voidStatus, cinemaId, limit: PAGE, offset: page * PAGE }));
    } catch (e) {
      setError(voidError(e, t));
    }
  }, [q, from, to, voidStatus, cinemaId, page, t]);
  useEffect(() => { load(); }, [load]);
  const change = (set) => (e) => { set(e.target.value); setPage(0); };
  const show = async (id) => {
    try { setOpen((await PosAPI.sale(id)).sale); } catch (e) { setError(voidError(e, t)); }
  };
  return (
    <section aria-labelledby="sales-title" className={card}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="sales-title" className="text-xl font-bold">{t("Sales", "ការលក់")} {data && <span className="text-base font-normal text-gray-400">({data.total})</span>}</h2>
        <div className="flex flex-wrap gap-3">
          <label><span className="sr-only">{t("Search receipt number", "ស្វែងរកលេខបង្កាន់ដៃ")}</span><input type="search" value={q} onChange={change(setQ)} placeholder={t("Receipt number", "លេខបង្កាន់ដៃ")} className={`${field} w-40`} /></label>
          <label className="text-sm text-gray-400">{t("From", "ពី")} <input type="date" value={from} onChange={change(setFrom)} className={`${field} ml-1`} /></label>
          <label className="text-sm text-gray-400">{t("To", "ដល់")} <input type="date" value={to} onChange={change(setTo)} className={`${field} ml-1`} /></label>
          <label><span className="sr-only">{t("Void state", "ស្ថានភាពលុប")}</span>
            <select value={voidStatus} onChange={change(setVoidStatus)} className={field}>
              <option value="">{t("All sales", "ការលក់ទាំងអស់")}</option>
              <option value="VOIDED">{t("Voided", "បានលុប")}</option>
              <option value="PENDING_APPROVAL">{t("Void pending", "រង់ចាំលុប")}</option>
              <option value="AWAITING_REFUND">{t("Refund approved", "អនុម័តសងប្រាក់")}</option>
            </select>
          </label>
        </div>
      </div>
      {error ? <Failed text={error} onRetry={load} t={t} /> : !data ? <Spinner t={t} /> : data.sales.length === 0 ? <Empty>{t("No sales match.", "គ្មានការលក់ត្រូវនឹងការស្វែងរកទេ។")}</Empty> : (
        <div className="relative overflow-x-auto mt-4">
          <table className="w-full text-[15px] text-left min-w-[680px]">
            <caption className="sr-only">{t("Sales, newest first", "ការលក់ ថ្មីបំផុតមុន")}</caption>
            <thead className="text-xs uppercase tracking-wide text-gray-400">
              <tr>
                {[["Receipt", "បង្កាន់ដៃ"], ["Cinema", "រោងភាពយន្ត"], ["Cashier", "អ្នកគិតលុយ"], ["Time", "ពេលវេលា"], ["Total", "សរុប"], ["Status", "ស្ថានភាព"]].map(([en, km]) => (
                  <th key={en} scope="col" className="py-3 pr-3 font-semibold">{t(en, km)}</th>
                ))}
                <th scope="col" className="py-3"><span className="sr-only">{t("Action", "សកម្មភាព")}</span></th>
              </tr>
            </thead>
            <tbody>
              {data.sales.map((s) => (
                <tr key={s.saleId} data-sale-id={s.saleId} className="border-t border-white/10">
                  <td className="py-3 pr-3 font-semibold">{s.receiptNo}</td>
                  <td className="py-3 pr-3 text-gray-300">{label(s.cinemaId)}</td>
                  <td className="py-3 pr-3 text-gray-300">{s.cashier}</td>
                  <td className="py-3 pr-3 text-gray-300">{formatShop(s.createdAt)}</td>
                  <td className="py-3 pr-3 font-semibold">{money(s.totalCents)}</td>
                  <td className="py-3 pr-3">{SALE_VOID[s.voidStatus] ? <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${SALE_VOID[s.voidStatus].cls}`}>{t(SALE_VOID[s.voidStatus].en, SALE_VOID[s.voidStatus].km)}</span> : <span className="text-gray-500">{t("Paid", "បានបង់")}</span>}</td>
                  <td className="py-3 text-right"><button type="button" onClick={() => show(s.saleId)} className={btnGhost}>{t("Open", "បើក")}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={page} pages={Math.max(1, Math.ceil(data.total / PAGE))} onPage={setPage} t={t} />}
      {open && (
        <Modal titleId="sale-open-title" title={`${t("Receipt", "បង្កាន់ដៃ")} ${open.receiptNo}`} onClose={() => setOpen(null)} wide>
          {open.voidRequest && <p className="mt-2 text-sm text-gray-300">{t("Void", "លុប")}: <RequestBadge status={open.voidRequest.status} t={t} /> “{open.voidRequest.reason}”</p>}
          <div className="my-4"><PosReceipt sale={open} t={t} isKhmer={isKhmer} /></div>
          <div className="flex flex-wrap justify-end gap-3">
            {open.void && <button type="button" onClick={() => onSlip(open.void.voidId)} className={`${btnRed} gap-2`}><Printer className="w-4 h-4" aria-hidden="true" /> {t("Void slip", "ប័ណ្ណលុប")}</button>}
            <button type="button" onClick={() => setOpen(null)} className={btnGhost}>{t("Close", "បិទ")}</button>
          </div>
        </Modal>
      )}
    </section>
  );
}

/* ---------------- report ---------------- */

const shopToday = (offsetDays = 0) => formatShop(new Date(Date.now() + offsetDays * 86400e3).toISOString()).slice(0, 10);

function Report({ t, cinemaId }) {
  const [from, setFrom] = useState(() => shopToday(-6));
  const [to, setTo] = useState(() => shopToday());
  const [rep, setRep] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    setRep(null);
    try {
      setRep(await PosAPI.report({ from, to, cinemaId }));
    } catch (e) {
      setError(voidError(e, t));
    }
  }, [from, to, cinemaId, t]);
  useEffect(() => { load(); }, [load]);
  const Stat = ({ label, value, sub, tone }) => (
    <div className="rounded-xl border border-white/10 bg-[#0B0E17] p-4">
      <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
      <p className={`text-3xl font-extrabold mt-1 ${tone || ""}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
  const Table = ({ title, head, rows }) => (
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
  return (
    <section aria-labelledby="report-title" className={card}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="report-title" className="text-xl font-bold">{t("Sales report", "របាយការណ៍លក់")}</h2>
        <div className="flex flex-wrap gap-3">
          <label className="text-sm text-gray-400">{t("From", "ពី")} <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${field} ml-1`} /></label>
          <label className="text-sm text-gray-400">{t("To", "ដល់")} <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${field} ml-1`} /></label>
        </div>
      </div>
      {error ? <Failed text={error} onRetry={load} t={t} /> : !rep ? <Spinner t={t} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3 mt-4" data-testid="report-cards">
            <Stat label={t("Gross sales", "ការលក់សរុប")} value={money(rep.grossCents)} sub={t(`${rep.salesCount} sales`, `${rep.salesCount} ការលក់`)} />
            <Stat label={t("Voids refunded", "ការលុបដែលបានសង")} value={`− ${money(rep.voidCents)}`} tone="text-red-300" sub={t(`${rep.voidCount} refunds, counted on the day the cash went back`, `${rep.voidCount} ការសងប្រាក់ រាប់នៅថ្ងៃដែលប្រាក់ត្រូវបានសង`)} />
            <Stat label={t("Net sales", "ការលក់សុទ្ធ")} value={money(rep.netCents)} tone="text-emerald-300" sub={t("gross minus voids", "ការលក់សរុប ដកការលុប")} />
          </div>
          {(rep.voids.ofEarlierSales.count > 0 || rep.voidedAfterRange.count > 0) && (
            <ul className="mt-3 text-sm text-gray-300 space-y-1">
              {rep.voids.ofEarlierSales.count > 0 && <li>{t(`Of the voids, ${rep.voids.ofEarlierSales.count} (${money(rep.voids.ofEarlierSales.cents)}) refunded sales made before this range.`, `ក្នុងចំណោមការលុប ${rep.voids.ofEarlierSales.count} (${money(rep.voids.ofEarlierSales.cents)}) ជាការសងប្រាក់សម្រាប់ការលក់មុនចន្លោះនេះ។`)}</li>}
              {rep.voidedAfterRange.count > 0 && <li>{t(`${rep.voidedAfterRange.count} sales in this range (${money(rep.voidedAfterRange.cents)}) were refunded later, after ${to}.`, `${rep.voidedAfterRange.count} ការលក់ក្នុងចន្លោះនេះ (${money(rep.voidedAfterRange.cents)}) ត្រូវបានសងនៅពេលក្រោយ បន្ទាប់ពី ${to}។`)}</li>}
            </ul>
          )}
          <Table title={t("By day", "តាមថ្ងៃ")} head={[t("Day", "ថ្ងៃ"), t("Sales", "ការលក់"), t("Gross", "សរុប"), t("Voids", "ការលុប"), t("Net", "សុទ្ធ")]}
            rows={rep.byDay.map((d) => [d.day, d.salesCount, money(d.grossCents), `− ${money(d.voidCents)}`, money(d.netCents)])} />
          <Table title={t("By item", "តាមទំនិញ")} head={[t("Item", "ទំនិញ"), t("Sold", "លក់"), t("Voided", "លុប"), t("Net qty", "ចំនួនសុទ្ធ"), t("Net", "សុទ្ធ")]}
            rows={rep.byItem.map((i) => [i.name, i.soldQuantity, i.voidedQuantity, i.netQuantity, money(i.netCents)])} />
          <Table title={t("By cashier", "តាមអ្នកគិតលុយ")} head={[t("Cashier", "អ្នកគិតលុយ"), t("Sales", "ការលក់"), t("Gross", "សរុប"), t("Voids", "ការលុប"), t("Net", "សុទ្ធ")]}
            rows={rep.byCashier.map((c) => [c.username, c.salesCount, money(c.grossCents), `− ${money(c.voidCents)}`, money(c.netCents)])} />
        </>
      )}
    </section>
  );
}

/* ---------------- the screen ---------------- */

export default function PosAdmin({ t, isKhmer }) {
  const [sub, setSub] = useState("queue");
  const [limitedTo, setLimitedTo] = useState(undefined); // undefined while loading, null = all cinemas, number = one cinema
  const [options, setOptions] = useState([]);
  const [pick, setPick] = useState("");
  const [dialog, setDialog] = useState(null); // { kind, request, reload }
  const [slip, setSlip] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const [me, br] = await Promise.allSettled([AuthAPI.me(), BranchesAPI.all()]);
      if (!live) return;
      setLimitedTo(me.status === "fulfilled" && me.value.cinemaId != null ? me.value.cinemaId : null);
      setOptions(br.status === "fulfilled" ? cinemaOptions(br.value.branches) : []);
    })();
    return () => { live = false; };
  }, []);

  const label = useMemo(() => {
    const m = new Map(options.map((o) => [o.id, o.label]));
    return (id) => m.get(id) || (id ? `#${id}` : "");
  }, [options]);
  const cinemaId = limitedTo ? "" : pick; // a limited manager is pinned by the server; nothing to send
  const labelHere = limitedTo || options.length <= 1 ? () => "" : label; // one cinema only: no need to name it on every card

  const done = (kind, err) => {
    const reload = dialog?.reload;
    setDialog(null);
    const text = {
      approve: t("Void approved. The cashier can now hand the cash back.", "បានយល់ព្រមលុប។ អ្នកគិតលុយអាចសងប្រាក់បានហើយ។"),
      reject: t("Void rejected. The cashier will see your reason.", "បានបដិសេធការលុប។ អ្នកគិតលុយនឹងឃើញហេតុផល។"),
      revoke: t("Approval withdrawn.", "បានដកការយល់ព្រម។"),
      withdraw: t("Request closed. The sale stays paid.", "បានបិទសំណើ។ ការលក់នៅតែបានបង់។"),
      reassign: t("Refund handed to the other cashier.", "បានប្ដូរអ្នកសងប្រាក់។"),
    }[kind];
    setMsg(err ? { ok: false, text: voidError(err, t) } : { ok: true, text });
    reload?.();
  };

  const openSlip = async (voidId) => {
    try { setSlip((await PosAPI.voidSlip(voidId)).void); } catch (e) { setMsg({ ok: false, text: voidError(e, t) }); }
  };

  return (
    <div className="space-y-5" lang={isKhmer ? "km" : "en"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={t("POS sections", "ផ្នែកម៉ាស៊ីនលក់")} className="flex gap-2 overflow-x-auto">
          {SUBS.map((s) => (
            <button key={s.key} type="button" role="tab" aria-selected={sub === s.key} onClick={() => setSub(s.key)} data-testid={`pos-sub-${s.key}`}
              className={`min-h-11 px-4 rounded-lg text-sm font-semibold whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 ${sub === s.key ? "bg-red-600 text-white" : "bg-[#141B2D] text-gray-200 hover:bg-[#1b2440]"}`}>{t(s.en, s.km)}</button>
          ))}
        </div>
        {limitedTo === null && options.length > 1 && (
          <label className="text-sm text-gray-400">{t("Cinema", "រោងភាពយន្ត")}{" "}
            <select value={pick} onChange={(e) => setPick(e.target.value)} className={`${field} ml-1`} data-testid="pos-cinema">
              <option value="">{t("All cinemas", "រោងភាពយន្តទាំងអស់")}</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
        )}
      </div>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.text}</p>}

      {limitedTo === undefined ? <Spinner t={t} /> : sub === "queue" ? (
        <Queue t={t} cinemaId={cinemaId} label={labelHere} onAct={(kind, request, reload) => { setMsg(null); setDialog({ kind, request, reload }); }} />
      ) : sub === "history" ? (
        <History t={t} cinemaId={cinemaId} label={labelHere} onSlip={openSlip} />
      ) : sub === "sales" ? (
        <Sales t={t} isKhmer={isKhmer} cinemaId={cinemaId} label={labelHere} onSlip={openSlip} />
      ) : (
        <Report t={t} cinemaId={cinemaId} />
      )}

      {dialog && dialog.kind === "reassign" && <ReassignDialog request={dialog.request} t={t} onClose={() => setDialog(null)} onDone={done} />}
      {dialog && dialog.kind !== "reassign" && <NoteDialog kind={dialog.kind} request={dialog.request} t={t} onClose={() => setDialog(null)} onDone={done} />}
      {slip && <SlipDialog slip={slip} t={t} isKhmer={isKhmer} onClose={() => setSlip(null)} />}
    </div>
  );
}
