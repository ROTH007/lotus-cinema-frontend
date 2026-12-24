// HR-3 dialogs: correct a record (or record one after the shift has ended), excuse an absence, void a wrong record.
// Nothing is final until the server says OK. A correction always carries a reason and shows the old and the new times side by side.
import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { HrAPI } from "../../api/client";
import { Modal } from "./AccountDialogs";
import { displayName } from "./hrShared";
import { dayLabel, timeRange } from "./rosterShared";
import { REASON_MIN, attError, attNote, checkTimes, clockText, defaultTimes } from "./attendanceShared";

const input = "w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-red-500";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";
const primary = "rounded-xl border border-red-500/50 bg-red-600/25 hover:bg-red-600/40 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2";

function Field({ id, label, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-gray-300 mb-1">{label}</label>
      {children}
      {hint ? <p className="text-xs text-gray-500 mt-1">{hint}</p> : null}
    </div>
  );
}
const Who = ({ item, t, isKhmer }) => (
  <p className="text-sm text-gray-300"><strong>{displayName(item.employee, isKhmer)}</strong> · {dayLabel(item.date, t)} {item.date} · {timeRange(item)}</p>
);
const timesText = (a, date) => (a ? `${clockText(a.clockIn, date)} → ${a.clockOut ? clockText(a.clockOut, date) : "…"}` : "—");

/* ---------------- correction ---------------- */
export function CorrectionDialog({ t, isKhmer, item, now, onClose, onDone }) {
  const start = defaultTimes(item);
  const [clockIn, setIn] = useState(start.clockIn);
  const [clockOut, setOut] = useState(start.clockOut);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const rec = item.attendance;
  const bad = checkTimes(clockIn, clockOut, now);
  const same = rec ? clockIn === rec.clockIn && (clockOut || "") === (rec.clockOut || "") : false;
  const ready = !bad && !same && reason.trim().length >= REASON_MIN;
  const submit = async (e) => {
    e.preventDefault(); if (!ready) return;
    setBusy(true); setError("");
    try { await HrAPI.correctAttendance(item.shiftId, { ...(rec ? { version: rec.version } : {}), clockIn, clockOut: clockOut || null, reason: reason.trim() }); onDone(t("Attendance saved.", "បានរក្សាទុកវត្តមាន។")); }
    catch (err) { setError(attError(err, t)); } finally { setBusy(false); }
  };
  return (
    <Modal title={rec ? t("Correct attendance", "កែតម្រូវវត្តមាន") : t("Record attendance", "កត់ត្រាវត្តមាន")} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="mt-4 space-y-3" data-testid="att-correct">
        <Who item={item} t={t} isKhmer={isKhmer} />
        <p className="text-xs text-gray-400" data-testid="att-old">{t("Recorded now", "បានកត់ត្រាបច្ចុប្បន្ន")}: <strong className="text-gray-200">{rec ? timesText(rec, item.date) : t("nothing", "គ្មាន")}</strong></p>
        {!rec && <p className="text-xs text-amber-200">{t("These are the planned times. Change them to what really happened.", "ទាំងនេះគឺជាម៉ោងដែលបានរៀបចំ។ សូមកែទៅជាអ្វីដែលបានកើតឡើងពិតប្រាកដ។")}</p>}
        <div className="grid sm:grid-cols-2 gap-3">
          <Field id="att-in" label={t("Checked in", "ម៉ោងចូល")}><input id="att-in" data-autofocus type="datetime-local" step={60} className={input} value={clockIn} onChange={(e) => setIn(e.target.value)} data-testid="att-in" /></Field>
          <Field id="att-out" label={t("Checked out (empty = still working)", "ម៉ោងចេញ (ទទេ = កំពុងធ្វើការ)")}><input id="att-out" type="datetime-local" step={60} className={input} value={clockOut} onChange={(e) => setOut(e.target.value)} data-testid="att-out" /></Field>
        </div>
        {bad && <p className="text-sm text-red-300" role="alert" data-testid="att-time-error">{attError({ code: bad }, t)}</p>}
        <Field id="att-reason" label={t("Reason (what was wrong)", "មូលហេតុ (អ្វីដែលខុស)")} hint={t(`At least ${REASON_MIN} characters.`, `យ៉ាងតិច ${REASON_MIN} តួអក្សរ។`)}>
          <textarea id="att-reason" rows={2} maxLength={300} className={input} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="att-reason" />
        </Field>
        <p className="text-xs text-gray-500">{attNote("correctInfo", t)}</p>
        {error && <p className="text-sm text-red-400" role="alert" data-testid="att-error">{error}</p>}
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" className={btn} onClick={onClose} disabled={busy}>{t("Cancel", "បោះបង់")}</button>
          <button type="submit" className={primary} disabled={!ready || busy} data-testid="att-save">{busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}{t("Save correction", "រក្សាទុកការកែតម្រូវ")}</button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- excuse / void: a reason and a confirmation ---------------- */
function ReasonDialog({ t, isKhmer, item, title, min, intro, confirm, run, tid, label, onClose }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = reason.trim().length >= min;
  const submit = async (e) => {
    e.preventDefault(); if (!ready) return;
    setBusy(true); setError("");
    try { await run(reason.trim()); } catch (err) { setError(attError(err, t)); } finally { setBusy(false); }
  };
  return (
    <Modal title={title} onClose={onClose} busy={busy}>
    <form onSubmit={submit} className="mt-4 space-y-3" data-testid={tid}>
      <Who item={item} t={t} isKhmer={isKhmer} />
      {intro}
      <Field id={`${tid}-reason`} label={label} hint={t(`At least ${min} characters.`, `យ៉ាងតិច ${min} តួអក្សរ។`)}>
        <textarea id={`${tid}-reason`} data-autofocus rows={2} maxLength={300} className={input} value={reason} onChange={(e) => setReason(e.target.value)} data-testid={`${tid}-reason`} />
      </Field>
      {error && <p className="text-sm text-red-400" role="alert" data-testid="att-error">{error}</p>}
      <div className="flex justify-end gap-2 mt-5">
        <button type="submit" className={primary} disabled={!ready || busy} data-testid={`${tid}-go`}>{busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}{confirm}</button>
      </div>
    </form>
    </Modal>
  );
}

export function ExcuseDialog({ t, isKhmer, item, onClose, onDone }) {
  return (
    <ReasonDialog t={t} isKhmer={isKhmer} item={item} onClose={onClose} tid="att-excuse" min={3}
      title={t("Excused absence", "អវត្តមានមានច្បាប់")} label={t("Reason (sick, leave, ...)", "មូលហេតុ (ឈឺ ច្បាប់ ...)")}
      intro={<p className="text-xs text-gray-400">{t("The shift will show as Excused, not Absent. No leave balance is kept. It can be voided later.", "វេននេះនឹងបង្ហាញថាមានច្បាប់ មិនមែនអវត្តមានទេ។ មិនរក្សាសមតុល្យច្បាប់ទេ។ អាចលុបចោលនៅពេលក្រោយ។")}</p>}
      confirm={t("Mark excused", "កំណត់ថាមានច្បាប់")}
      run={async (reason) => { await HrAPI.excuse(item.shiftId, reason); onDone(t("Marked as an excused absence.", "បានកំណត់ជាអវត្តមានមានច្បាប់។")); }} />
  );
}

export function VoidDialog({ t, isKhmer, item, onClose, onDone }) {
  const rec = item.attendance;
  const was = rec.excused ? t("The excuse is kept in the history, marked void.", "ច្បាប់ត្រូវបានរក្សាទុកក្នុងប្រវត្តិ ដោយកំណត់ថាលុបចោល។")
    : `${t("Recorded", "បានកត់ត្រា")}: ${timesText(rec, item.date)}. ${t("It is kept in the history, marked void, and the shift can be recorded again.", "វាត្រូវបានរក្សាទុកក្នុងប្រវត្តិ ដោយកំណត់ថាលុបចោល ហើយអាចកត់ត្រាវេនម្តងទៀត។")}`;
  return (
    <ReasonDialog t={t} isKhmer={isKhmer} item={item} onClose={onClose} tid="att-void" min={REASON_MIN}
      title={t("Void this record", "លុបចោលកំណត់ត្រានេះ")} label={t("Reason (what was wrong)", "មូលហេតុ (អ្វីដែលខុស)")}
      intro={<p className="text-xs text-gray-400">{was}</p>}
      confirm={t("Void record", "លុបចោលកំណត់ត្រា")}
      run={async (reason) => { await HrAPI.voidAttendance(rec.id, { version: rec.version, reason }); onDone(t("Record voided. It stays in the history.", "បានលុបចោលកំណត់ត្រា។ វានៅក្នុងប្រវត្តិ។")); }} />
  );
}
