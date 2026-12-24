// HR-2 dialogs: add a shift or day off to the unsaved week, edit or cancel a saved shift, copy a week.
// Nothing here is final until the server says OK: a new shift only joins the draft until "Save week" (one request, all or nothing).
import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { HrAPI } from "../../api/client";
import { Modal } from "./AccountDialogs";
import { displayName } from "./hrShared";
import { addDays, dayLabel, hoursText, planTimes, rosterNote, shiftError, skipText, timeRange } from "./rosterShared";

const input = "w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-red-500";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";
const primary = "rounded-xl border border-red-500/50 bg-red-600/25 hover:bg-red-600/40 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";

function Field({ id, label, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-gray-300 mb-1">{label}</label>
      {children}
      {hint ? <p className="text-xs text-gray-500 mt-1">{hint}</p> : null}
    </div>
  );
}

// the typed times, in words: "8 h", "ends the next day"
function Summary({ t, kind, start, end }) {
  if (kind === "OFF") return <p className="text-sm text-amber-200" data-testid="shift-summary">{t("The whole calendar day off.", "ឈប់សម្រាកពេញមួយថ្ងៃប្រតិទិន។")}</p>;
  const p = planTimes(start, end);
  if (!p.ok) return <p className="text-sm text-red-300" role="alert" data-testid="shift-summary">{p.code === "BAD_LENGTH" ? t("A shift is 1 to 12 hours long.", "វេនមានរយៈពេល ១ ដល់ ១២ ម៉ោង។") : t("Enter a start and end time (HH:MM).", "បញ្ចូលម៉ោងចាប់ផ្តើម និងបញ្ចប់ (HH:MM)។")}</p>;
  return <p className="text-sm text-amber-200" data-testid="shift-summary">{hoursText(p.minutes, t)}{p.overnight ? ` · ${t("ends the next day", "បញ្ចប់នៅថ្ងៃបន្ទាប់")}` : ""}</p>;
}

/* ---------------- add to the unsaved week ---------------- */
export function ShiftDialog({ t, isKhmer, employee, date, onClose, onAdd }) {
  const [kind, setKind] = useState("WORK");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [noteText, setNote] = useState("");
  const ready = kind === "OFF" || planTimes(start, end).ok;
  const submit = (e) => { e.preventDefault(); if (ready) onAdd({ employeeId: employee.id, date, kind, startTime: kind === "OFF" ? "00:00" : start, endTime: kind === "OFF" ? "00:00" : end, note: noteText.trim() || null }); };
  return (
    <Modal title={t("Add to the week", "បន្ថែមទៅសប្តាហ៍")} onClose={onClose} busy={false}>
      <form onSubmit={submit} className="mt-4 space-y-3" data-testid="shift-form">
        <p className="text-sm text-gray-300"><strong>{displayName(employee, isKhmer)}</strong> · {dayLabel(date, t)} {date}</p>
        <fieldset className="flex gap-4 text-sm">
          <legend className="sr-only">{t("Kind", "ប្រភេទ")}</legend>
          <label className="flex items-center gap-2"><input type="radio" name="kind" checked={kind === "WORK"} onChange={() => setKind("WORK")} data-testid="shift-kind-work" />{t("Shift", "វេនការងារ")}</label>
          <label className="flex items-center gap-2"><input type="radio" name="kind" checked={kind === "OFF"} onChange={() => setKind("OFF")} data-testid="shift-kind-off" />{t("Day off", "ថ្ងៃឈប់សម្រាក")}</label>
        </fieldset>
        {kind === "WORK" && (
          <div className="grid grid-cols-2 gap-3">
            <Field id="shift-start" label={t("Start", "ចាប់ផ្តើម")}><input id="shift-start" data-autofocus type="time" step={900} className={input} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
            <Field id="shift-end" label={t("End", "បញ្ចប់")}><input id="shift-end" type="time" step={900} className={input} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
          </div>
        )}
        <Summary t={t} kind={kind} start={start} end={end} />
        <p className="text-xs text-gray-500">{kind === "OFF" ? rosterNote("dayOff", t) : rosterNote("overnight", t)}</p>
        <Field id="shift-note" label={t("Note (optional, not private data)", "កំណត់ចំណាំ (មិនបង្ខំ មិនមែនព័ត៌មានឯកជន)")}><input id="shift-note" className={input} maxLength={200} value={noteText} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" className={btn} onClick={onClose}>{t("Cancel", "បោះបង់")}</button>
          <button type="submit" className={primary} disabled={!ready} data-testid="shift-add">{t("Add", "បន្ថែម")}</button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- edit or cancel a saved shift ---------------- */
export function ShiftEditDialog({ t, isKhmer, employee, shift, canEdit, onClose, onDone }) {
  const off = shift.kind === "OFF";
  const [start, setStart] = useState(shift.startTime);
  const [end, setEnd] = useState(shift.endTime);
  const [noteText, setNote] = useState(shift.note || "");
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState("edit"); // edit | cancel
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = (fn, text) => async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try { await fn(); onDone(text); } catch (err) { setError(shiftError(err, t)); } finally { setBusy(false); }
  };
  const changed = off ? noteText !== (shift.note || "") : (start !== shift.startTime || end !== shift.endTime || noteText !== (shift.note || ""));
  const ready = off || planTimes(start, end).ok;
  const save = run(() => HrAPI.editShift(shift.id, { version: shift.version, ...(off ? {} : { startTime: start, endTime: end }), note: noteText.trim() || null }), t("Shift saved.", "បានរក្សាទុកវេន។"));
  const cancel = run(() => HrAPI.cancelShifts([shift.id], reason), t("Shift cancelled. It stays in the history.", "បានបោះបង់វេន។ វានៅក្នុងប្រវត្តិ។"));
  return (
    <Modal title={off ? t("Day off", "ថ្ងៃឈប់សម្រាក") : t("Shift", "វេនការងារ")} onClose={onClose} busy={busy}>
      <div className="mt-4 space-y-3" data-testid="shift-edit">
        <p className="text-sm text-gray-300"><strong>{displayName(employee, isKhmer)}</strong> · {dayLabel(shift.date, t)} {shift.date}{off ? "" : ` · ${timeRange(shift)}`}</p>
        {canEdit && mode === "edit" && (
          <form onSubmit={save} className="space-y-3">
            {!off && (
              <div className="grid grid-cols-2 gap-3">
                <Field id="edit-start" label={t("Start", "ចាប់ផ្តើម")}><input id="edit-start" data-autofocus type="time" step={900} className={input} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
                <Field id="edit-end" label={t("End", "បញ្ចប់")}><input id="edit-end" type="time" step={900} className={input} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
              </div>
            )}
            {!off && <Summary t={t} kind="WORK" start={start} end={end} />}
            <Field id="edit-note" label={t("Note", "កំណត់ចំណាំ")}><input id="edit-note" className={input} maxLength={200} value={noteText} onChange={(e) => setNote(e.target.value)} /></Field>
            {error && <p role="alert" className="text-sm text-red-400" data-testid="shift-error">{error}</p>}
            <div className="flex flex-wrap justify-between gap-2 mt-4">
              <button type="button" className={`${btn} border-red-500/40`} onClick={() => { setMode("cancel"); setError(""); }} data-testid="shift-cancel-mode">{off ? t("Cancel this day off", "បោះបង់ថ្ងៃឈប់សម្រាកនេះ") : t("Cancel this shift", "បោះបង់វេននេះ")}</button>
              <span className="flex gap-2">
                <button type="button" className={btn} onClick={onClose} disabled={busy}>{t("Close", "បិទ")}</button>
                <button type="submit" className={primary} disabled={busy || !changed || !ready} data-testid="shift-save">{busy ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" aria-hidden="true" /> : null}{t("Save", "រក្សាទុក")}</button>
              </span>
            </div>
          </form>
        )}
        {canEdit && mode === "cancel" && (
          <form onSubmit={cancel} className="space-y-3">
            <Field id="cancel-reason" label={t("Reason (3 characters or more)", "មូលហេតុ (៣តួអក្សរឡើង)")}><textarea id="cancel-reason" data-autofocus className={input} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
            {error && <p role="alert" className="text-sm text-red-400" data-testid="shift-error">{error}</p>}
            <div className="flex justify-end gap-2 mt-4">
              <button type="button" className={btn} onClick={() => setMode("edit")} disabled={busy}>{t("Back", "ត្រឡប់")}</button>
              <button type="submit" className={primary} disabled={busy || reason.trim().length < 3} data-testid="shift-cancel-confirm">{t("Cancel shift", "បោះបង់វេន")}</button>
            </div>
          </form>
        )}
        {!canEdit && <div className="flex justify-end"><button type="button" className={btn} onClick={onClose}>{t("Close", "បិទ")}</button></div>}
        {shift.note && !canEdit && <p className="text-sm text-gray-400">{shift.note}</p>}
      </div>
    </Modal>
  );
}

/* ---------------- copy a week (preview first) ---------------- */
export function CopyDialog({ t, isKhmer, cinemaId, fromWeek, toWeek, employees, onClose, onDone }) {
  const [from, setFrom] = useState(fromWeek);
  const [pv, setPv] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null); // the error itself, translated when drawn: this effect must not depend on `t`
  const error = err ? shiftError(err, t) : "";
  useEffect(() => {
    let live = true; setPv(null); setErr(null);
    HrAPI.copyWeek({ cinemaId, fromWeek: from, toWeek, preview: true }).then((r) => live && setPv(r)).catch((e) => live && setErr(e));
    return () => { live = false; };
  }, [cinemaId, from, toWeek]);
  const names = new Map((employees || []).map((e) => [e.id, displayName(e, isKhmer)]));
  const go = async () => { setBusy(true); setErr(null); try { const r = await HrAPI.copyWeek({ cinemaId, fromWeek: from, toWeek }); onDone(r); } catch (e) { setErr(e); } finally { setBusy(false); } };
  return (
    <Modal title={t("Copy a week", "ចម្លងសប្តាហ៍")} onClose={onClose} busy={busy}>
      <div className="mt-4 space-y-3" data-testid="copy-dialog">
        <Field id="copy-from" label={t("Copy shifts from the week starting", "ចម្លងវេនពីសប្តាហ៍ចាប់ផ្តើម")}>
          <select id="copy-from" className={input} value={from} onChange={(e) => setFrom(e.target.value)}>
            {[1, 2, 3, 4].map((n) => <option key={n} value={addDays(toWeek, -7 * n)}>{addDays(toWeek, -7 * n)}</option>)}
          </select>
        </Field>
        <p className="text-sm text-gray-300">{t("Into the week starting", "ចូលក្នុងសប្តាហ៍ចាប់ផ្តើម")} <strong>{toWeek}</strong></p>
        {!pv && !error && <div className="flex justify-center py-4" role="status"><Loader2 className="w-5 h-5 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>}
        {pv && (
          <div data-testid="copy-preview">
            <p className="text-sm text-amber-200">{t(`${pv.created} shift(s) will be copied; ${pv.skipped.length} will be skipped.`, `វេន ${pv.created} នឹងត្រូវបានចម្លង៖ ${pv.skipped.length} នឹងត្រូវរំលង។`)}</p>
            {pv.skipped.length > 0 && (
              <ul className="mt-2 max-h-40 overflow-y-auto text-sm text-gray-300 list-disc pl-5" data-testid="copy-skipped">
                {pv.skipped.slice(0, 50).map((s, i) => <li key={i}>{names.get(s.employeeId) || `#${s.employeeId}`} · {dayLabel(s.date, t)} {s.kind === "OFF" ? t("day off", "ថ្ងៃឈប់សម្រាក") : `${s.startTime}–${s.endTime}`}: {skipText(s.reason, t)}</li>)}
              </ul>
            )}
            <p className="text-xs text-gray-500 mt-2">{t("Nothing is overwritten. Nothing is saved until you confirm.", "គ្មានអ្វីត្រូវបានសរសេរជាន់ទេ។ គ្មានអ្វីត្រូវបានរក្សាទុកទេរហូតដល់អ្នកបញ្ជាក់។")}</p>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-red-400" data-testid="copy-error">{error}</p>}
        <div className="flex justify-end gap-2 mt-4">
          <button type="button" className={btn} onClick={onClose} disabled={busy}>{t("Cancel", "បោះបង់")}</button>
          <button type="button" className={primary} onClick={go} disabled={busy || !pv || pv.created === 0} data-testid="copy-confirm">{busy ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" aria-hidden="true" /> : null}{t("Copy", "ចម្លង")}</button>
        </div>
      </div>
    </Modal>
  );
}
