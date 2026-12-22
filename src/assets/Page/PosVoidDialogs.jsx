// The dialogs of the void workflow, in the till's dark style: ask for a void, confirm the cash refund, a note for an approver's
// decision, hand a refund to another cashier, and the void slip. Each is a real modal (role=dialog, Escape closes unless busy).
import React, { useEffect, useRef, useState } from "react";
import { Banknote, Loader2, Printer } from "lucide-react";
import { PosAPI } from "../../api/client";
import { money, formatShop } from "./posShared";
import { NOTE_MAX, REASON_MAX, answerLost, noteOk, printSlip, reasonOk, voidError } from "./posVoidShared";
import PosVoidSlip from "./PosVoidSlip";

const focusCls = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";
const field = `w-full rounded-xl bg-[#0B0E17] border border-white/15 px-3 py-2 text-[15px] ${focusCls}`;
export const btnGhost = `min-h-11 px-4 rounded-xl text-sm font-semibold border border-white/15 hover:bg-white/5 disabled:opacity-40 ${focusCls}`;
export const btnRed = `min-h-11 px-4 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-700 text-white disabled:opacity-40 inline-flex items-center justify-center gap-2 ${focusCls}`;
export const btnGreen = `min-h-11 px-4 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40 inline-flex items-center justify-center gap-2 ${focusCls}`;

export function Modal({ titleId, title, onClose, busy, children, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const first = ref.current?.querySelector("[data-autofocus]") || ref.current?.querySelector("textarea, input, select, button");
    first?.focus();
  }, []);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`w-full ${wide ? "max-w-lg" : "max-w-md"} max-h-[94vh] overflow-y-auto rounded-2xl bg-[#0F1422] border border-white/10 p-5 shadow-2xl text-white`}>
        <h2 id={titleId} className="text-xl font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

const Err = ({ text }) => (text ? <p role="alert" className="mt-3 text-sm text-red-400">{text}</p> : null);
const Count = ({ n, max, ok, t }) => (
  <p className={`text-xs mt-1 text-right ${ok ? "text-gray-400" : "text-amber-300"}`}>{n}/{max}{!ok && n < 5 ? ` · ${t("a little more detail, please", "សូមបន្ថែមព័ត៌មានបន្តិច")}` : ""}</p>
);

/* ---------------- the cashier asks ---------------- */

export function RequestVoidDialog({ sale, t, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ok = reasonOk(reason);
  const submit = async (e) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await PosAPI.askVoid(sale.saleId, reason.trim());
      onDone(r.request);
    } catch (err) {
      setError(voidError(err, t));
      setBusy(false);
    }
  };
  return (
    <Modal titleId="void-ask-title" title={t("Request a void", "ស្នើលុបការលក់")} onClose={onClose} busy={busy}>
      <form onSubmit={submit}>
        <p className="mt-2 text-sm text-gray-300">
          {t("Receipt", "បង្កាន់ដៃ")} <b>{sale.receiptNo}</b> · {money(sale.totalCents)} · {formatShop(sale.createdAt)}
        </p>
        <p className="mt-2 text-sm text-gray-400">{t("A manager must approve first. Nothing is refunded until you hand back the cash and confirm.", "អ្នកគ្រប់គ្រងត្រូវយល់ព្រមជាមុន។ គ្មានអ្វីត្រូវបានសងវិញទេ រហូតដល់អ្នកប្រគល់ប្រាក់ រួចបញ្ជាក់។")}</p>
        <label className="block mt-4 text-sm font-semibold" htmlFor="void-reason">{t("Why is this sale being voided?", "ហេតុអ្វីបានជាលុបការលក់នេះ?")}</label>
        <textarea id="void-reason" data-autofocus value={reason} onChange={(e) => setReason(e.target.value.slice(0, REASON_MAX))} rows={4} className={`${field} mt-1`}
          placeholder={t("e.g. Customer returned the popcorn, it was cold", "ឧ. អតិថិជនសងពោតវិញ ព្រោះត្រជាក់")} aria-describedby="void-reason-count" />
        <div id="void-reason-count"><Count n={reason.trim().length} max={REASON_MAX} ok={ok} t={t} /></div>
        <Err text={error} />
        <div className="flex flex-wrap justify-end gap-3 mt-5">
          <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>{t("Cancel", "បោះបង់")}</button>
          <button type="submit" disabled={!ok || busy} className={btnRed} data-testid="void-submit">
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} {t("Send for approval", "ផ្ញើសុំការយល់ព្រម")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- the cashier hands the cash back ---------------- */

// Confirm only after the cash is in the customer's hand. A lost answer is retried with the same request: the server never pays twice.
export function RefundDialog({ request, t, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lost, setLost] = useState(false);
  const go = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await PosAPI.completeVoid(request.id);
      onDone(r.void, !!r.duplicate);
    } catch (e) {
      if (answerLost(e)) {
        setLost(true);
        setError(t("We could not confirm the answer. Press Retry: the same refund will not be paid twice.", "មិនអាចបញ្ជាក់ចម្លើយបានទេ។ សូមចុចព្យាយាមម្ដងទៀត៖ ការសងប្រាក់ដដែលនឹងមិនត្រូវបានសងពីរដងទេ។"));
      } else {
        setLost(false);
        setError(voidError(e, t));
      }
      setBusy(false);
    }
  };
  return (
    <Modal titleId="void-refund-title" title={t("Confirm the cash refund", "បញ្ជាក់ការសងប្រាក់")} onClose={onClose} busy={busy}>
      <p className="mt-2 text-sm text-gray-300">{t("Receipt", "បង្កាន់ដៃ")} <b>{request.receiptNo}</b></p>
      <p className="text-center text-4xl font-extrabold my-5" data-testid="refund-amount">{money(request.totalCents)}</p>
      <p className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
        {t("Hand this cash to the customer first, then confirm. This records the refund and cannot be undone.", "ប្រគល់ប្រាក់នេះដល់អតិថិជនជាមុន រួចទើបបញ្ជាក់។ នេះកត់ត្រាការសងប្រាក់ ហើយមិនអាចត្រឡប់វិញបានទេ។")}
      </p>
      <Err text={error} />
      <div className="flex flex-wrap justify-end gap-3 mt-5">
        <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>{t("Not yet", "មិនទាន់")}</button>
        <button type="button" onClick={go} disabled={busy} className={btnGreen} data-testid="refund-confirm" data-autofocus>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Banknote className="w-4 h-4" aria-hidden="true" />}
          {lost ? t("Retry", "ព្យាយាមម្ដងទៀត") : t(`Confirm cash refund of ${money(request.totalCents)}`, `បញ្ជាក់ការសងប្រាក់ ${money(request.totalCents)}`)}
        </button>
      </div>
    </Modal>
  );
}

/* ---------------- the slip ---------------- */

export function SlipDialog({ slip, duplicate, t, isKhmer, onClose }) {
  const printRef = useRef(null);
  useEffect(() => {
    document.body.dataset.printing = "slip";
    printRef.current?.focus();
    return () => { delete document.body.dataset.printing; };
  }, []);
  return (
    <Modal titleId="void-slip-title" title={t("Refund recorded", "បានកត់ត្រាការសងប្រាក់")} onClose={onClose} wide>
      {duplicate && <p className="text-sm text-amber-300 mt-1">{t("This refund was already recorded. Showing its slip.", "ការសងប្រាក់នេះបានកត់ត្រារួចហើយ។ កំពុងបង្ហាញប័ណ្ណ។")}</p>}
      <div className="my-4"><PosVoidSlip slip={slip} t={t} isKhmer={isKhmer} /></div>
      <div className="grid grid-cols-2 gap-3">
        <button ref={printRef} type="button" onClick={printSlip} className={btnRed} data-testid="print-slip"><Printer className="w-4 h-4" aria-hidden="true" /> {t("Print void slip", "បោះពុម្ពប័ណ្ណលុប")}</button>
        <button type="button" onClick={onClose} className={btnGhost}>{t("Close", "បិទ")}</button>
      </div>
    </Modal>
  );
}

/* ---------------- an approver's decision with a note ---------------- */

// kind: approve (note optional) | reject (note required) | revoke (optional) | withdraw (required)
const KIND = {
  approve: { en: "Approve this void?", km: "យល់ព្រមលុបនេះ?", ok: ["Approve", "យល់ព្រម"], required: false, green: true, call: (id, note) => PosAPI.approveVoid(id, note),
    help: ["The cashier can then hand the cash back and confirm. Nothing is refunded until they do. The approval lasts until the end of the shop day.", "បន្ទាប់មកអ្នកគិតលុយអាចប្រគល់ប្រាក់ រួចបញ្ជាក់។ គ្មានអ្វីត្រូវបានសងទេរហូតដល់ពួកគេធ្វើ។ ការយល់ព្រមមានសុពលភាពដល់ចុងថ្ងៃលក់។"] },
  reject: { en: "Reject this void?", km: "បដិសេធការលុបនេះ?", ok: ["Reject", "បដិសេធ"], required: true, call: (id, note) => PosAPI.rejectVoid(id, note),
    help: ["The cashier will see your reason.", "អ្នកគិតលុយនឹងឃើញហេតុផលរបស់អ្នក។"] },
  revoke: { en: "Withdraw the approval?", km: "ដកការយល់ព្រមមកវិញ?", ok: ["Withdraw approval", "ដកការយល់ព្រម"], required: false, call: (id, note) => PosAPI.revokeVoid(id, note),
    help: ["Use this only if no cash has been handed back. The sale stays paid.", "ប្រើតែនៅពេលមិនទាន់បានសងប្រាក់។ ការលក់នៅតែបានបង់។"] },
  withdraw: { en: "Close this request?", km: "បិទសំណើនេះ?", ok: ["Close request", "បិទសំណើ"], required: true, call: (id, note) => PosAPI.withdrawVoid(id, note),
    help: ["The cashier who asked is no longer here, so nobody can finish it. The sale stays paid and no money moves. This is recorded in the audit log.", "អ្នកគិតលុយដែលបានស្នើលែងនៅទីនេះ ដូច្នេះគ្មានអ្នកអាចបញ្ចប់បានទេ។ ការលក់នៅតែបានបង់ ហើយគ្មានប្រាក់ផ្លាស់ទីទេ។ ត្រូវបានកត់ត្រាក្នុងកំណត់ហេតុសវនកម្ម។"] },
};

export function NoteDialog({ kind, request, t, onClose, onDone }) {
  const k = KIND[kind];
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ok = k.required ? noteOk(note) : note.trim().length <= NOTE_MAX;
  const submit = async (e) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError("");
    try {
      await k.call(request.id, note.trim());
      onDone(kind);
    } catch (err) {
      setError(voidError(err, t));
      setBusy(false);
      if (["ALREADY_DECIDED", "NOT_APPROVED", "NOT_OPEN", "CHANGED"].includes(err.code)) onDone(kind, err);
    }
  };
  return (
    <Modal titleId="void-note-title" title={t(k.en, k.km)} onClose={onClose} busy={busy}>
      <form onSubmit={submit}>
        <p className="mt-2 text-sm text-gray-300">{t("Receipt", "បង្កាន់ដៃ")} <b>{request.receiptNo}</b> · {money(request.totalCents)} · {request.requestedBy.name}</p>
        <p className="mt-1 text-sm text-gray-400">“{request.reason}”</p>
        <p className="mt-3 text-sm text-gray-400">{t(k.help[0], k.help[1])}</p>
        <label htmlFor="void-note" className="block mt-4 text-sm font-semibold">{k.required ? t("Reason (shown in the record)", "ហេតុផល (បង្ហាញក្នុងកំណត់ត្រា)") : t("Note (optional)", "កំណត់ចំណាំ (ជម្រើស)")}</label>
        <textarea id="void-note" data-autofocus value={note} onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))} rows={3} className={`${field} mt-1`} />
        {k.required && <Count n={note.trim().length} max={NOTE_MAX} ok={ok} t={t} />}
        <Err text={error} />
        <div className="flex flex-wrap justify-end gap-3 mt-5">
          <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>{t("Cancel", "បោះបង់")}</button>
          <button type="submit" disabled={!ok || busy} className={k.green ? btnGreen : btnRed} data-testid={`void-${kind}-submit`}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} {t(k.ok[0], k.ok[1])}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- hand an approved refund to another cashier ---------------- */

export function ReassignDialog({ request, t, onClose, onDone }) {
  const [staff, setStaff] = useState(null);
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [sure, setSure] = useState(false); // the approver's word that no cash has been handed to the customer yet
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    PosAPI.staff({ cinemaId: request.cinemaId })
      .then((r) => live && setStaff(r.staff.filter((s) => s.cinemaId === request.cinemaId && s.id !== request.requestedBy.id && s.id !== request.refunder.id)))
      .catch((e) => live && (setStaff([]), setError(voidError(e, t))));
    return () => { live = false; };
  }, [request, t]);
  const ok = !!to && noteOk(note) && sure;
  const submit = async (e) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError("");
    try {
      await PosAPI.reassignVoid(request.id, { assignTo: Number(to), note: note.trim(), cashNotReturned: true });
      onDone("reassign");
    } catch (err) {
      setError(voidError(err, t));
      setBusy(false);
      if (["NOT_APPROVED", "CHANGED"].includes(err.code)) onDone("reassign", err);
    }
  };
  return (
    <Modal titleId="void-reassign-title" title={t("Hand this refund to another cashier", "ប្ដូរអ្នកសងប្រាក់ទៅអ្នកគិតលុយផ្សេង")} onClose={onClose} busy={busy} wide>
      <form onSubmit={submit}>
        <p className="mt-2 text-sm text-gray-300">{t("Receipt", "បង្កាន់ដៃ")} <b>{request.receiptNo}</b> · {money(request.totalCents)}</p>
        <p className="mt-1 text-sm text-gray-400">
          {t("Asked by", "អ្នកស្នើ")} {request.requestedBy.name} · {t("approved by", "យល់ព្រមដោយ")} {request.decidedBy?.name}. {t("Both stay on the record.", "ទាំងពីរនៅតែមានក្នុងកំណត់ត្រា។")}
        </p>
        <label htmlFor="void-assignee" className="block mt-4 text-sm font-semibold">{t("Cashier who will hand back the cash", "អ្នកគិតលុយដែលនឹងសងប្រាក់")}</label>
        {!staff ? (
          <div className="py-3"><Loader2 className="w-5 h-5 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
        ) : staff.length === 0 ? (
          <p className="mt-1 text-sm text-amber-300">{t("There is no other cashier at this cinema.", "គ្មានអ្នកគិតលុយផ្សេងនៅរោងភាពយន្តនេះទេ។")}</p>
        ) : (
          <select id="void-assignee" data-autofocus value={to} onChange={(e) => setTo(e.target.value)} className={`${field} mt-1`}>
            <option value="">{t("Choose…", "ជ្រើសរើស…")}</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <label htmlFor="void-reassign-note" className="block mt-4 text-sm font-semibold">{t("Why (shown in the record)", "ហេតុអ្វី (បង្ហាញក្នុងកំណត់ត្រា)")}</label>
        <textarea id="void-reassign-note" value={note} onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))} rows={2} className={`${field} mt-1`} />
        <Count n={note.trim().length} max={NOTE_MAX} ok={noteOk(note)} t={t} />
        <label className="flex items-start gap-3 mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm cursor-pointer">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-1 w-5 h-5 flex-none accent-red-600" data-testid="cash-not-returned" />
          <span>{t("I have confirmed that NO cash has been handed to the customer for this refund. If you are not sure, find out first: two people could otherwise pay it.", "ខ្ញុំបានបញ្ជាក់ថា មិនទាន់មានប្រាក់ប្រគល់ដល់អតិថិជនសម្រាប់ការសងប្រាក់នេះទេ។ បើមិនច្បាស់ សូមពិនិត្យមុន ព្រោះមនុស្សពីរនាក់អាចសងម្ដងទៀត។")}</span>
        </label>
        <Err text={error} />
        <div className="flex flex-wrap justify-end gap-3 mt-5">
          <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>{t("Cancel", "បោះបង់")}</button>
          <button type="submit" disabled={!ok || busy} className={btnRed} data-testid="void-reassign-submit">
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} {t("Hand over", "ប្ដូរអ្នកទទួល")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
