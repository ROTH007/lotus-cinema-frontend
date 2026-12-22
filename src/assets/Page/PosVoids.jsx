// Till → Voids: the cashier's void requests and the refunds handed to them. A request waits for a manager; once approved, the
// cashier hands the cash back and confirms here; a rejection shows the manager's reason. Refresh keeps the list current.
import React, { useCallback, useEffect, useState } from "react";
import { Banknote, Loader2, RefreshCw, Printer } from "lucide-react";
import { PosAPI } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { money } from "./posShared";
import { REQUEST_STATUS, cashierActions, isOpen, timeLeft, voidError, when } from "./posVoidShared";
import { RefundDialog, SlipDialog, btnGhost, btnGreen } from "./PosVoidDialogs";

const FILTERS = [
  { key: "open", en: "Open", km: "កំពុងដំណើរការ", match: isOpen },
  { key: "closed", en: "Finished", km: "បានបញ្ចប់", match: (r) => !isOpen(r) },
  { key: "all", en: "All", km: "ទាំងអស់", match: () => true },
];

export function RequestBadge({ status, t }) {
  const s = REQUEST_STATUS[status] || REQUEST_STATUS.CANCELLED;
  return <span className={`inline-block text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${s.cls}`}>{t(s.en, s.km)}</span>;
}

export default function PosVoids({ t, isKhmer, onChanged }) {
  const { user } = useAuth();
  const [filter, setFilter] = useState("open");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [refund, setRefund] = useState(null); // request being confirmed
  const [slip, setSlip] = useState(null); // { slip, duplicate }
  const [note, setNote] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setRows((await PosAPI.voidRequests({ limit: 100 })).requests);
    } catch (e) {
      setError(voidError(e, t));
      setRows((r) => r || []);
    }
  }, [t]);
  useEffect(() => {
    load();
    const id = setInterval(() => document.visibilityState === "visible" && load(), 30000);
    return () => clearInterval(id);
  }, [load]);

  const cancel = async (r) => {
    setBusyId(r.id);
    setNote(null);
    try {
      await PosAPI.cancelVoid(r.id);
      setNote({ ok: true, text: t("Request cancelled.", "បានលុបចោលសំណើ។") });
    } catch (e) {
      setNote({ ok: false, text: voidError(e, t) });
    } finally {
      setBusyId(null);
      await load();
      onChanged?.();
    }
  };

  const openSlip = async (r) => {
    setBusyId(r.id);
    try {
      setSlip({ slip: (await PosAPI.voidSlip(r.voidId)).void, duplicate: false });
    } catch (e) {
      setNote({ ok: false, text: voidError(e, t) });
    } finally {
      setBusyId(null);
    }
  };

  const shown = rows ? rows.filter(FILTERS.find((f) => f.key === filter).match) : null;

  return (
    <section aria-labelledby="voids-title" className="bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="voids-title" className="text-2xl font-bold">{t("Voids", "ការលុបការលក់")}</h2>
        <div className="flex items-center gap-2">
          <div role="group" aria-label={t("Filter", "ត្រង")} className="flex gap-2">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}
                className={`min-h-11 px-4 rounded-lg text-sm font-semibold ${filter === f.key ? "bg-red-600 text-white" : "bg-[#141B2D] text-gray-200 hover:bg-[#1b2440]"}`}>{t(f.en, f.km)}</button>
            ))}
          </div>
          <button type="button" onClick={load} aria-label={t("Refresh", "ផ្ទុកឡើងវិញ")} className={`${btnGhost} px-3`}><RefreshCw className="w-4 h-4" aria-hidden="true" /></button>
        </div>
      </div>
      <p className="mt-2 text-sm text-gray-400">{t("A manager approves a void. After that, hand the cash back and confirm it here.", "អ្នកគ្រប់គ្រងយល់ព្រមលុប។ បន្ទាប់មកសងប្រាក់ រួចបញ្ជាក់នៅទីនេះ។")}</p>
      {note && <p role="status" className={`mt-3 text-sm ${note.ok ? "text-emerald-400" : "text-red-400"}`}>{note.text}</p>}

      {error ? (
        <div role="alert" className="py-10 text-center"><p className="text-red-400">{error}</p><button type="button" onClick={load} className={`${btnGhost} mt-3`}>{t("Try again", "ព្យាយាមម្ដងទៀត")}</button></div>
      ) : !shown ? (
        <div className="flex justify-center py-14"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
      ) : shown.length === 0 ? (
        <p className="py-14 text-center text-gray-400">{filter === "open" ? t("Nothing waiting. Request a void from Orders or Receipts.", "គ្មានអ្វីកំពុងរង់ចាំទេ។ ស្នើលុបពីប្រវត្តិលក់ ឬបង្កាន់ដៃ។") : t("No requests here.", "គ្មានសំណើនៅទីនេះទេ។")}</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {shown.map((r) => {
            const a = cashierActions(r, user?.id);
            return (
              <li key={r.id} data-request-id={r.id} data-status={r.status} className={`rounded-xl border p-4 ${a.confirm ? "border-emerald-500/50 bg-emerald-500/5" : "border-white/10 bg-[#0B0E17]"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-lg">{r.receiptNo} <span className="font-semibold text-gray-300">· {money(r.totalCents)}</span></p>
                    <p className="text-xs text-gray-400">{t("Asked", "បានស្នើ")} {when(r.createdAt)}{!a.handedToMe && r.requestedBy ? "" : ` · ${t("by", "ដោយ")} ${r.requestedBy.name}`}</p>
                  </div>
                  <RequestBadge status={r.status} t={t} />
                </div>
                <p className="mt-2 text-[15px] break-words">“{r.reason}”</p>
                {r.status === "REJECTED" && (
                  <p className="mt-2 text-sm rounded-lg bg-red-500/10 border border-red-500/30 p-2 text-red-200">
                    {t("Manager's reason", "ហេតុផលរបស់អ្នកគ្រប់គ្រង")}: {r.decisionNote} <span className="text-red-300/70">({r.decidedBy?.name}, {when(r.decidedAt)})</span>
                  </p>
                )}
                {r.status === "WITHDRAWN" && <p className="mt-2 text-sm text-gray-300">{t("Closed by", "បិទដោយ")} {r.closedBy?.name}: {r.closedNote}</p>}
                {(r.status === "REVOKED" || r.status === "EXPIRED") && <p className="mt-2 text-sm text-gray-300">{r.status === "REVOKED" ? t("A manager withdrew the approval.", "អ្នកគ្រប់គ្រងបានដកការយល់ព្រម។") : t("The approval ran out at the end of the shop day.", "ការយល់ព្រមបានផុតកំណត់នៅចុងថ្ងៃលក់។")} {t("Ask again from Orders if it is still needed.", "ស្នើម្ដងទៀតពីប្រវត្តិលក់ បើនៅតែត្រូវការ។")}</p>}
                {a.handedToMe && r.assignedBy && <p className="mt-2 text-sm text-sky-200">{t("Handed to you by", "ប្រគល់ឱ្យអ្នកដោយ")} {r.assignedBy.name}: {r.assignedNote}</p>}
                {a.handedAway && r.status === "APPROVED" && <p className="mt-2 text-sm text-sky-200">{t("A manager handed this refund to", "អ្នកគ្រប់គ្រងបានប្ដូរការសងប្រាក់នេះទៅ")} {r.assignedTo?.name}. {t("You no longer need to refund it.", "អ្នកលែងត្រូវសងវាទៀតទេ។")}</p>}
                {r.status === "APPROVED" && (
                  <p className="mt-2 text-sm text-emerald-200">{t("Approved by", "យល់ព្រមដោយ")} {r.decidedBy?.name} · {timeLeft(r.approvalExpiresAt, Date.now(), t)}</p>
                )}
                <div className="flex flex-wrap gap-3 mt-3">
                  {a.confirm && (
                    <button type="button" onClick={() => setRefund(r)} className={btnGreen} data-testid="open-refund">
                      <Banknote className="w-4 h-4" aria-hidden="true" /> {t(`Confirm cash refund of ${money(r.totalCents)}`, `បញ្ជាក់ការសងប្រាក់ ${money(r.totalCents)}`)}
                    </button>
                  )}
                  {a.cancel && <button type="button" onClick={() => cancel(r)} disabled={busyId === r.id} className={btnGhost}>{t("Cancel request", "លុបចោលសំណើ")}</button>}
                  {r.status === "COMPLETED" && r.voidId && (
                    <button type="button" onClick={() => openSlip(r)} disabled={busyId === r.id} className={`${btnGhost} inline-flex items-center gap-2`}><Printer className="w-4 h-4" aria-hidden="true" /> {t("Void slip", "ប័ណ្ណលុប")} {r.voidReceiptNo}</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {refund && (
        <RefundDialog request={refund} t={t} onClose={() => setRefund(null)}
          onDone={(v, duplicate) => { setRefund(null); setSlip({ slip: v, duplicate }); load(); onChanged?.(); }} />
      )}
      {slip && <SlipDialog slip={slip.slip} duplicate={slip.duplicate} t={t} isKhmer={isKhmer} onClose={() => setSlip(null)} />}
    </section>
  );
}
