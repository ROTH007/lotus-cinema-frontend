// HR-2: the weekly roster of one branch. HR and Superadmin plan any branch, a head manager any branch, a branch manager their own (the server decides:
// `canEdit` comes from it). New shifts are collected in a DRAFT and sent with ONE "Save week" request: all or nothing. A saved shift is edited or
// cancelled one at a time. Managers see names, positions and times only; the private HR fields never reach this screen.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Copy, Loader2, Plus, Printer, Save } from "lucide-react";
import { HrAPI } from "../../api/client";
import { DEPARTMENTS, branchName, displayName, label, statusLabel } from "./hrShared";
import { ShiftDialog, ShiftEditDialog, CopyDialog } from "./RosterDialogs";
import { addDays, dayLabel, hoursText, mondayOf, rosterNote, rosterWarningShort, rosterWarningText, shiftError, timeRange } from "./rosterShared";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6 min-w-0";
const input = "rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-red-500";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2";
const primary = "rounded-xl border border-red-500/50 bg-red-600/25 hover:bg-red-600/40 px-3 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2";
const chipBase = "block w-full whitespace-nowrap text-left rounded-lg border px-2 py-1 text-xs font-semibold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";

function Chip({ s, t, onClick, draft, error }) {
  if (s.elsewhere) return <span className={`${chipBase.replace("whitespace-nowrap", "whitespace-normal")} border-dashed border-white/20 text-gray-500 bg-black/20`} title={t("Busy at another branch", "ជាប់ធ្វើការនៅសាខាផ្សេង")}>{t("Elsewhere", "សាខាផ្សេង")} {timeRange(s)}{s.branch ? ` · ${s.branch}` : ""}</span>;
  const off = s.kind === "OFF";
  const tone = error ? "border-red-500/70 bg-red-500/15 text-red-200" : draft ? "border-dashed border-amber-400/70 bg-amber-500/10 text-amber-200" : off ? "border-gray-600/50 bg-gray-700/40 text-gray-300" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200";
  const text = off ? t("Day off", "ថ្ងៃឈប់សម្រាក") : timeRange(s);
  return onClick
    ? <button type="button" className={`${chipBase} ${tone} hover:brightness-125`} onClick={onClick} data-testid={draft ? "roster-draft" : "roster-shift"}>{text}{s.note ? " ·" : ""}</button>
    : <span className={`${chipBase} ${tone}`} data-testid={draft ? "roster-draft" : "roster-shift"}>{text}</span>;
}

export default function RosterPanel({ t, isKhmer, meta }) {
  const branches = meta.branches;
  const [cinemaId, setCinemaId] = useState(branches.length ? branches[0].cinemaId : "");
  const [week, setWeek] = useState(mondayOf(meta.today));
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState([]);
  const [rowErr, setRowErr] = useState({});
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [day, setDay] = useState(0); // phone layout: one day at a time
  const seq = useRef(0);
  const keyN = useRef(0);

  const load = useCallback(async () => {
    if (!cinemaId) return;
    const mine = ++seq.current;
    setLoading(true);
    try { const r = await HrAPI.roster(cinemaId, week); if (mine === seq.current) { setData(r); setErr(null); } }
    catch (e) { if (mine === seq.current) setErr(e); } finally { if (mine === seq.current) setLoading(false); }
  }, [cinemaId, week]);
  useEffect(() => { load(); }, [load]);

  const discardOk = () => !draft.length || window.confirm(t("Discard the unsaved shifts?", "បោះបង់វេនដែលមិនទាន់រក្សាទុកឬ?"));
  const go = (fn) => () => { if (!discardOk()) return; setDraft([]); setRowErr({}); setMsg(null); fn(); };

  const add = (row) => { setDraft((d) => [...d, { ...row, key: ++keyN.current }]); setDialog(null); setRowErr({}); };
  const removeDraft = (key) => setDraft((d) => d.filter((x) => x.key !== key));
  const save = async () => {
    setSaving(true); setMsg(null); setRowErr({});
    try {
      const r = await HrAPI.saveShifts(draft.map((d) => ({ employeeId: d.employeeId, cinemaId, kind: d.kind, date: d.date, startTime: d.startTime, endTime: d.endTime, note: d.note })));
      setDraft([]);
      setMsg({ ok: true, text: t(`Saved ${r.created.length} shift(s).`, `បានរក្សាទុកវេន ${r.created.length}។`) + (r.warnings.length ? " " + t(`${r.warnings.length} warning(s) below.`, `មានការព្រមាន ${r.warnings.length} ខាងក្រោម។`) : "") });
      load();
    } catch (e) {
      const errors = (e.data && e.data.errors) || [];
      const m = {}; errors.forEach((x) => { if (draft[x.index]) m[draft[x.index].key] = shiftError(x, t); });
      setRowErr(m);
      setMsg({ ok: false, text: errors.length ? t("Nothing was saved. Fix the shifts marked in red.", "គ្មានអ្វីត្រូវបានរក្សាទុកទេ។ សូមកែវេនដែលដាក់សញ្ញាក្រហម។") : shiftError(e, t) });
    } finally { setSaving(false); }
  };

  if (err && err.code === "SHIFTS_NOT_SET_UP") return <div className={`${card} text-center`} role="alert"><p className="text-amber-200" data-testid="roster-not-set-up">{rosterNote("notSet", t)}</p></div>;
  if (!branches.length) return <div className={card}>{t("No branch to show.", "គ្មានសាខាបង្ហាញទេ។")}</div>;
  const days = data ? data.days : [...Array(7)].map((_, i) => addDays(week, i));
  const employees = data ? data.employees : [];
  const canEdit = !!(data && data.canEdit);
  const draftOf = (empId, d) => draft.filter((x) => x.employeeId === empId && x.date === d);
  const closed = data && data.branch.status !== "ACTIVE";

  const cellOf = (e, d) => {
    const cell = e.days[d];
    return (
      <div className="space-y-1 min-h-[2.5rem]" data-testid={`roster-cell-${e.id}-${d}`}>
        {cell.shifts.map((s, i) => <Chip key={s.id || `x${i}`} s={s} t={t} onClick={s.id && !s.elsewhere ? () => setDialog({ type: "edit", employee: e, shift: s }) : undefined} />)}
        {draftOf(e.id, d).map((x) => (
          <span key={x.key} className="flex items-start gap-1">
            <Chip s={{ ...x, overnight: x.kind === "WORK" && x.endTime <= x.startTime }} t={t} draft error={rowErr[x.key]} />
            <button type="button" className="text-gray-400 hover:text-white text-xs px-1" aria-label={t("Remove from the unsaved week", "ដកចេញពីសប្តាហ៍ដែលមិនទាន់រក្សាទុក")} onClick={() => removeDraft(x.key)}>×</button>
          </span>
        ))}
        {draftOf(e.id, d).map((x) => rowErr[x.key] ? <p key={`m${x.key}`} className="text-[11px] text-red-300" role="alert">{rowErr[x.key]}</p> : null)}
        {canEdit && cell.assigned && e.status !== "ENDED" && (
          <button type="button" className="text-gray-500 hover:text-white print:hidden" aria-label={t("Add shift", "បន្ថែមវេន")} onClick={() => setDialog({ type: "add", employee: e, date: d })} data-testid={`roster-add-${e.id}-${d}`}><Plus className="w-4 h-4" aria-hidden="true" /></button>
        )}
        {!cell.assigned && !cell.shifts.length && <span className="text-gray-700 text-xs" title={t("Not assigned to this branch that day", "មិនបានចាត់តាំងនៅសាខានេះថ្ងៃនោះ")}>·</span>}
      </div>
    );
  };

  const who = (e) => (
    <div className="min-w-0">
      <p className="font-semibold truncate">{displayName(e, isKhmer)}</p>
      <p className="text-xs text-gray-500 truncate">{e.position} · {label(DEPARTMENTS, e.department, t)}{e.status !== "ACTIVE" ? ` · ${statusLabel(e.status, t)}` : ""}</p>
    </div>
  );
  const warn = (e) => (
    <div className="flex flex-wrap gap-1">
      {e.warnings.map((w, i) => <span key={i} title={rosterWarningText(w, t)} className="inline-flex items-center gap-1 rounded-full border border-yellow-500/30 bg-yellow-500/10 text-yellow-300 px-2 py-0.5 text-[11px] font-semibold" data-testid="roster-warning"><AlertTriangle className="w-3 h-3" aria-hidden="true" />{rosterWarningShort(w, t)}</span>)}
    </div>
  );

  return (
    <div className="space-y-4" lang={isKhmer ? "km" : "en"} data-testid="roster">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {branches.length > 1 && (
          <select className={input} value={cinemaId} onChange={(e) => go(() => setCinemaId(Number(e.target.value)))()} aria-label={t("Branch", "សាខា")} data-testid="roster-branch">
            {branches.map((b) => <option key={b.cinemaId} value={b.cinemaId}>{branchName(b, t, isKhmer)}</option>)}
          </select>
        )}
        <button type="button" className={btn} onClick={go(() => setWeek(addDays(week, -7)))} aria-label={t("Previous week", "សប្តាហ៍មុន")} data-testid="roster-prev"><ChevronLeft className="w-4 h-4" aria-hidden="true" /></button>
        <span className="text-sm font-semibold" data-testid="roster-week">{week} → {addDays(week, 6)}</span>
        <button type="button" className={btn} onClick={go(() => setWeek(addDays(week, 7)))} aria-label={t("Next week", "សប្តាហ៍បន្ទាប់")} data-testid="roster-next"><ChevronRight className="w-4 h-4" aria-hidden="true" /></button>
        <button type="button" className={btn} onClick={go(() => setWeek(mondayOf(meta.today)))} data-testid="roster-today">{t("This week", "សប្តាហ៍នេះ")}</button>
        <span className="flex-1" />
        {canEdit && <button type="button" className={btn} onClick={() => setDialog({ type: "copy" })} disabled={!!draft.length} data-testid="roster-copy"><Copy className="w-4 h-4" aria-hidden="true" />{t("Copy a week", "ចម្លងសប្តាហ៍")}</button>}
        <button type="button" className={btn} onClick={() => window.print()} aria-label={t("Print the week", "បោះពុម្ពសប្តាហ៍")}><Printer className="w-4 h-4" aria-hidden="true" /></button>
        {canEdit && <button type="button" className={primary} onClick={save} disabled={!draft.length || saving} data-testid="roster-save">{saving ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Save className="w-4 h-4" aria-hidden="true" />}{t("Save week", "រក្សាទុកសប្តាហ៍")}{draft.length ? ` (${draft.length})` : ""}</button>}
      </div>

      {data && <h2 className="text-lg font-bold print:text-black">{branchName(data.branch, t, isKhmer)} · {week}</h2>}
      {closed && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-200 text-sm px-3 py-2" role="status" data-testid="roster-closed">{rosterNote("closed", t)}</p>}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`} data-testid="roster-message">{msg.text}</p>}
      {err && <p role="alert" className="text-sm text-red-400">{shiftError(err, t)}</p>}
      {draft.length > 0 && <p className="text-xs text-amber-200 print:hidden">{t(`${draft.length} unsaved shift(s). `, `វេន ${draft.length} មិនទាន់រក្សាទុក។ `)}{rosterNote("saveWeek", t)}</p>}

      <section className={card} aria-label={t("Weekly roster", "កាលវិភាគប្រចាំសប្តាហ៍")}>
        {!data && loading ? <div className="flex justify-center py-10" role="status"><Loader2 className="w-6 h-6 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div> : (
          <>
            {/* wide screens: the week as a grid */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm min-w-[66rem]" data-testid="roster-table">
                <caption className="sr-only">{t("Weekly roster", "កាលវិភាគប្រចាំសប្តាហ៍")}</caption>
                <thead className="text-xs text-gray-500"><tr className="border-b border-white/10 text-left">
                  <th className="py-2 pr-3 font-medium w-48">{t("Employee", "និយោជិត")}</th>
                  {days.map((d) => <th key={d} className={`py-2 pr-2 font-medium min-w-[6.5rem] ${d === meta.today ? "text-red-300" : ""}`}>{dayLabel(d, t)}</th>)}
                  <th className="py-2 font-medium">{t("Week", "សប្តាហ៍")}</th>
                </tr></thead>
                <tbody>
                  {employees.map((e) => (
                    <tr key={e.id} className="border-b border-white/5 align-top" data-testid="roster-row">
                      <td className="py-2 pr-3">{who(e)}</td>
                      {days.map((d) => <td key={d} className="py-2 pr-2">{cellOf(e, d)}</td>)}
                      <td className="py-2 whitespace-nowrap"><span className="font-semibold" data-testid="roster-hours">{hoursText(e.weeklyMinutes, t)}</span>{warn(e)}</td>
                    </tr>
                  ))}
                  {data && !employees.length && <tr><td colSpan={9} className="py-8 text-center text-gray-500">{t("No staff are assigned to this branch this week.", "គ្មានបុគ្គលិកត្រូវបានចាត់តាំងនៅសាខានេះសប្តាហ៍នេះទេ។")}</td></tr>}
                </tbody>
                {data && employees.length > 0 && (
                  <tfoot className="text-xs text-gray-400"><tr className="border-t border-white/10">
                    <td className="py-2 pr-3">{t("On shift", "ក្នុងវេន")}</td>
                    {days.map((d) => <td key={d} className="py-2 pr-2">{data.dayTotals[d].people} · {hoursText(data.dayTotals[d].minutes, t)}</td>)}
                    <td />
                  </tr></tfoot>
                )}
              </table>
            </div>
            {/* phones: one day at a time */}
            <div className="md:hidden" data-testid="roster-phone">
              <div className="flex gap-1 overflow-x-auto pb-2" role="tablist" aria-label={t("Day", "ថ្ងៃ")}>
                {days.map((d, i) => <button key={d} type="button" role="tab" aria-selected={day === i} className={`${btn} shrink-0 ${day === i ? "border-red-500/60 bg-red-600/25" : ""}`} onClick={() => setDay(i)}>{dayLabel(d, t)}</button>)}
              </div>
              <ul className="divide-y divide-white/5">
                {employees.map((e) => (
                  <li key={e.id} className="py-3 space-y-1">
                    {who(e)}
                    {cellOf(e, days[day])}
                    <p className="text-xs text-gray-500">{t("Week", "សប្តាហ៍")}: {hoursText(e.weeklyMinutes, t)}</p>
                    {warn(e)}
                  </li>
                ))}
                {data && !employees.length && <li className="py-6 text-center text-gray-500">{t("No staff are assigned to this branch this week.", "គ្មានបុគ្គលិកត្រូវបានចាត់តាំងនៅសាខានេះសប្តាហ៍នេះទេ។")}</li>}
              </ul>
            </div>
          </>
        )}
        <p className="text-xs text-gray-500 mt-4" data-testid="roster-provisional">{rosterNote("provisional", t)}</p>
      </section>

      {dialog && dialog.type === "add" && <ShiftDialog t={t} isKhmer={isKhmer} employee={dialog.employee} date={dialog.date} onClose={() => setDialog(null)} onAdd={add} />}
      {dialog && dialog.type === "edit" && <ShiftEditDialog t={t} isKhmer={isKhmer} employee={dialog.employee} shift={dialog.shift} canEdit={canEdit} onClose={() => setDialog(null)} onDone={(text) => { setDialog(null); setMsg({ ok: true, text }); load(); }} />}
      {dialog && dialog.type === "copy" && <CopyDialog t={t} isKhmer={isKhmer} cinemaId={cinemaId} fromWeek={addDays(week, -7)} toWeek={week} employees={employees} onClose={() => setDialog(null)} onDone={(r) => { setDialog(null); setMsg({ ok: true, text: t(`Copied ${r.created} shift(s); ${r.skipped.length} skipped.`, `បានចម្លងវេន ${r.created}៖ រំលង ${r.skipped.length}។`) }); load(); }} />}
    </div>
  );
}
