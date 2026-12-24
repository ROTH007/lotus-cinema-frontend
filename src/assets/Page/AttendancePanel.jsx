// HR-3: attendance of one branch, day or week. Check in / Check out are single clicks; the SERVER stamps the time. Present, late, absent and incomplete are
// derived by the server from the HR-2 shift and the record. HR and Superadmin work any branch, a head manager any branch, a branch manager their own (the
// server decides: `canEdit` comes from it). Managers see names, positions and times only; the private HR fields never reach this screen.
import React, { useCallback, useRef, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, LogIn, LogOut, Pencil, RefreshCw } from "lucide-react";
import { HrAPI } from "../../api/client";
import { DEPARTMENTS, branchName, displayName, label } from "./hrShared";
import { addDays, dayLabel, mondayOf, timeRange } from "./rosterShared";
import { STATE_ORDER, attError, attNote, clockText, flagShort, flagText, minutesText, stateLabel, stateTone, toneOfVariance, varianceText } from "./attendanceShared";
import { CorrectionDialog, ExcuseDialog, VoidDialog } from "./AttendanceDialogs";
import useVisiblePoll from "./useVisiblePoll";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6 min-w-0";
const input = "rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-red-500";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2";
const small = "rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 whitespace-nowrap";
const go = "rounded-lg border border-red-500/50 bg-red-600/30 hover:bg-red-600/45 px-3 py-1.5 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 whitespace-nowrap";

function StateChip({ item, t }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${stateTone(item.state)}`} data-testid="att-state">{stateLabel(item.state, t)}</span>
      {item.lateMinutes > 0 && <span className="text-[11px] text-yellow-300 whitespace-nowrap">{t(`${item.lateMinutes} min late`, `យឺត ${item.lateMinutes} នាទី`)}</span>}
      {item.flags.map((f) => <span key={f} title={flagText(f, t)} className="inline-flex items-center gap-1 rounded-full border border-yellow-500/30 bg-yellow-500/10 text-yellow-300 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"><AlertTriangle className="w-3 h-3" aria-hidden="true" />{flagShort(f, t)}</span>)}
    </span>
  );
}

function Actions({ item, t, canEdit, busy, onCheckIn, onCheckOut, onDialog }) {
  if (!canEdit) return null;
  const c = item.can, rec = item.attendance;
  const none = !c.checkIn && !c.checkOut && !c.excuse && !c.correct && !c.void;
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid="att-actions">
      {c.checkIn && <button type="button" className={go} disabled={busy} onClick={onCheckIn} data-testid="att-checkin">{busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <LogIn className="w-3.5 h-3.5" aria-hidden="true" />}{t("Check in", "ចូល")}</button>}
      {c.checkOut && <button type="button" className={go} disabled={busy} onClick={onCheckOut} data-testid="att-checkout">{busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <LogOut className="w-3.5 h-3.5" aria-hidden="true" />}{t("Check out", "ចេញ")}</button>}
      {!c.checkIn && item.whyNot === "TOO_EARLY" && <span className="text-[11px] text-gray-500 whitespace-nowrap" title={attNote("early", t)}>{t("Opens 1 h before", "បើកមុន ១ ម៉ោង")}</span>}
      {!c.checkIn && item.whyNot === "SHIFT_ENDED" && !rec && <span className="text-[11px] text-gray-500 whitespace-nowrap" title={attNote("ended", t)} data-testid="att-ended-note">{t("Shift ended", "វេនបានបញ្ចប់")}</span>}
      {c.correct && <button type="button" className={small} onClick={() => onDialog("correct")} data-testid="att-correct-btn"><Pencil className="w-3 h-3" aria-hidden="true" />{rec ? t("Correct", "កែតម្រូវ") : t("Record", "កត់ត្រា")}</button>}
      {c.excuse && <button type="button" className={small} onClick={() => onDialog("excuse")} data-testid="att-excuse-btn">{t("Excuse", "មានច្បាប់")}</button>}
      {c.void && <button type="button" className={small} onClick={() => onDialog("void")} data-testid="att-void-btn">{t("Void", "លុបចោល")}</button>}
      {none && <span className="text-gray-700 text-xs">—</span>}
    </div>
  );
}

export default function AttendancePanel({ t, isKhmer, meta }) {
  const branches = meta.branches;
  const [cinemaId, setCinemaId] = useState(branches.length ? branches[0].cinemaId : "");
  const [mode, setMode] = useState("day");
  const [date, setDate] = useState(meta.today);
  const [filter, setFilter] = useState("ALL");
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [msg, setMsg] = useState(null);
  const [spin, setSpin] = useState(false);

  const from = mode === "week" ? mondayOf(date) : date, to = mode === "week" ? addDays(from, 6) : date;
  const key = `${cinemaId}|${from}|${to}`;
  const keyRef = useRef(key); keyRef.current = key;
  const refresh = useVisiblePoll({
    ask: async () => { const k = keyRef.current; const r = await HrAPI.attendance(cinemaId, from, to); return { ...r, _key: k }; },
    onData: (r) => { if (r._key === keyRef.current) { setData(r); setErr(null); } setSpin(false); },
    onError: (e) => { setErr(e); setSpin(false); },
    enabled: !!cinemaId,
    key,
  });
  const reload = useCallback(() => { setSpin(true); refresh(); }, [refresh]);

  const act = (item, fn, okText) => async () => {
    setBusyId(item.shiftId); setMsg(null);
    try { const r = await fn(); setMsg({ ok: true, text: okText(r) }); }
    catch (e) { setMsg({ ok: false, text: attError(e, t) }); }
    finally { setBusyId(null); refresh(); }
  };
  const done = (text) => { setDialog(null); setMsg({ ok: true, text }); refresh(); };
  const move = (d) => { setDate(d); setMsg(null); setFilter("ALL"); };

  if (err && err.code === "ATTENDANCE_NOT_SET_UP") return <div className={`${card} text-center`} role="alert"><p className="text-amber-200" data-testid="att-not-set-up">{attNote("notSet", t)}</p></div>;
  if (!branches.length) return <div className={card}>{t("No branch to show.", "គ្មានសាខាបង្ហាញទេ។")}</div>;

  const items = data ? data.items : [];
  const attention = (i) => (i.state === "INCOMPLETE" || i.state === "NOT_ARRIVED" ? 0 : 1);
  const shown = items.filter((i) => filter === "ALL" || i.state === filter).sort((a, b) => attention(a) - attention(b) || (a.date + a.startTime).localeCompare(b.date + b.startTime) || a.employee.fullName.localeCompare(b.employee.fullName));
  const counts = data ? data.total.counts : {};
  const canEdit = !!(data && data.canEdit);
  const names = new Map(items.map((i) => [i.employee.id, i.employee]));
  const closed = data && data.branch.status !== "ACTIVE";
  const total = data ? data.total : null;

  const timeCell = (i, stamp) => {
    const a = i.attendance;
    return <span className="whitespace-nowrap">{clockText(stamp, i.date)}{a && a.corrected && stamp ? <Pencil className="inline w-3 h-3 ml-1 text-sky-300" aria-label={t("Corrected", "បានកែតម្រូវ")} /> : null}</span>;
  };
  const hoursCell = (i) => (
    <span className="whitespace-nowrap" data-testid="att-hours">
      {i.actualMinutes !== null ? <><strong>{minutesText(i.actualMinutes, t)}</strong> <span className="text-gray-500">/ {minutesText(i.plannedMinutes, t)}</span> <span className={`text-xs ${toneOfVariance(i.varianceMinutes)}`}>{varianceText(i.varianceMinutes, t)}</span></>
        : <span className="text-gray-500">— / {minutesText(i.plannedMinutes, t)}{i.state === "INCOMPLETE" ? <span className="block text-[11px] text-orange-300">{t("no hours until corrected", "គ្មានម៉ោងរហូតដល់កែតម្រូវ")}</span> : null}</span>}
    </span>
  );
  const who = (i) => (
    <div className="min-w-0">
      <p className="font-semibold truncate">{displayName(i.employee, isKhmer)}</p>
      <p className="text-xs text-gray-500 truncate">{i.employee.position} · {label(DEPARTMENTS, i.employee.department, t)}</p>
    </div>
  );
  const actions = (i) => (
    <Actions item={i} t={t} canEdit={canEdit} busy={busyId === i.shiftId}
      onCheckIn={act(i, () => HrAPI.checkIn(i.shiftId), (r) => t(`${displayName(i.employee, isKhmer)} checked in at ${r.item.attendance.clockIn.slice(11, 16)}.`, `${displayName(i.employee, isKhmer)} បានចូលម៉ោង ${r.item.attendance.clockIn.slice(11, 16)}។`))}
      onCheckOut={act(i, () => HrAPI.checkOut(i.shiftId, i.attendance.version), (r) => t(`${displayName(i.employee, isKhmer)} checked out at ${r.item.attendance.clockOut.slice(11, 16)}.`, `${displayName(i.employee, isKhmer)} បានចេញម៉ោង ${r.item.attendance.clockOut.slice(11, 16)}។`))}
      onDialog={(type) => setDialog({ type, item: i })} />
  );
  const shiftCell = (i) => <span className="whitespace-nowrap">{mode === "week" || i.date !== from ? <span className="text-gray-400">{dayLabel(i.date, t)} </span> : null}{timeRange(i)}</span>;

  return (
    <div className="space-y-4" lang={isKhmer ? "km" : "en"} data-testid="attendance">
      <div className="flex flex-wrap items-center gap-2">
        {branches.length > 1 && (
          <select className={input} value={cinemaId} onChange={(e) => { setCinemaId(Number(e.target.value)); setData(null); setFilter("ALL"); setMsg(null); }} aria-label={t("Branch", "សាខា")} data-testid="att-branch">
            {branches.map((b) => <option key={b.cinemaId} value={b.cinemaId}>{branchName(b, t, isKhmer)}</option>)}
          </select>
        )}
        <div className="flex rounded-xl border border-white/15 overflow-hidden" role="group" aria-label={t("Range", "ជួរ")}>
          {["day", "week"].map((m) => <button key={m} type="button" aria-pressed={mode === m} className={`px-3 py-2 text-sm font-semibold ${mode === m ? "bg-red-600/30" : "bg-white/5 hover:bg-white/10"}`} onClick={() => { setMode(m); setFilter("ALL"); }} data-testid={`att-mode-${m}`}>{m === "day" ? t("Day", "ថ្ងៃ") : t("Week", "សប្តាហ៍")}</button>)}
        </div>
        <button type="button" className={btn} onClick={() => move(addDays(date, mode === "week" ? -7 : -1))} aria-label={t("Previous", "មុន")} data-testid="att-prev"><ChevronLeft className="w-4 h-4" aria-hidden="true" /></button>
        <span className="text-sm font-semibold" data-testid="att-range">{mode === "week" ? `${from} → ${to}` : `${dayLabel(from, t)} ${from}`}</span>
        <button type="button" className={btn} onClick={() => move(addDays(date, mode === "week" ? 7 : 1))} aria-label={t("Next", "បន្ទាប់")} data-testid="att-next"><ChevronRight className="w-4 h-4" aria-hidden="true" /></button>
        <button type="button" className={btn} onClick={() => move(meta.today)} data-testid="att-today">{t("Today", "ថ្ងៃនេះ")}</button>
        <span className="flex-1" />
        {data && <span className="text-xs text-gray-400" data-testid="att-clock" title={attNote("serverTime", t)}>{t("Server time", "ម៉ោងម៉ាស៊ីនមេ")} {data.now.slice(11, 16)}</span>}
        <button type="button" className={btn} onClick={reload} aria-label={t("Refresh", "ផ្ទុកឡើងវិញ")} data-testid="att-refresh"><RefreshCw className={`w-4 h-4 ${spin ? "animate-spin" : ""}`} aria-hidden="true" /></button>
      </div>

      {data && <h2 className="text-lg font-bold">{branchName(data.branch, t, isKhmer)}</h2>}
      {closed && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-200 text-sm px-3 py-2" role="status">{t("This branch is temporarily closed.", "សាខានេះបិទជាបណ្ដោះអាសន្ន។")}</p>}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`} data-testid="att-message">{msg.text}</p>}
      {err && err.code !== "ATTENDANCE_NOT_SET_UP" && <p role="alert" className="text-sm text-red-400">{attError(err, t)}</p>}

      {data && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("Filter by status", "ត្រងតាមស្ថានភាព")} data-testid="att-summary">
          <button type="button" aria-pressed={filter === "ALL"} onClick={() => setFilter("ALL")} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${filter === "ALL" ? "border-red-500/60 bg-red-600/25" : "border-white/15 bg-white/5 hover:bg-white/10"}`}>{t("All", "ទាំងអស់")} {Object.values(counts).reduce((a, b) => a + b, 0)}</button>
          {STATE_ORDER.map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(filter === s ? "ALL" : s)} data-testid={`att-count-${s}`}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${stateTone(s)} ${filter === s ? "ring-2 ring-red-500" : "opacity-90 hover:opacity-100"} ${counts[s] ? "" : "opacity-40"}`}>{stateLabel(s, t)} {counts[s] || 0}</button>
          ))}
          {total && <span className="ml-auto text-xs text-gray-400 self-center" data-testid="att-total">{t("Planned", "បានរៀបចំ")} {minutesText(total.plannedMinutes, t)} · {t("Worked", "បានធ្វើការ")} {minutesText(total.actualMinutes, t)}{total.plannedCountedMinutes ? <span className={toneOfVariance(total.varianceMinutes)}> ({varianceText(total.varianceMinutes, t)})</span> : null}</span>}
        </div>
      )}

      <section className={card} aria-label={t("Attendance", "វត្តមាន")}>
        {!data && !err ? <div className="flex justify-center py-10" role="status"><Loader2 className="w-6 h-6 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div> : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm min-w-[56rem]" data-testid="att-table">
                <caption className="sr-only">{t("Attendance", "វត្តមាន")}</caption>
                <thead className="text-xs text-gray-500"><tr className="border-b border-white/10 text-left">
                  <th className="py-2 pr-3 font-medium">{t("Employee", "និយោជិត")}</th><th className="py-2 pr-3 font-medium">{t("Shift", "វេន")}</th>
                  <th className="py-2 pr-3 font-medium">{t("In", "ចូល")}</th><th className="py-2 pr-3 font-medium">{t("Out", "ចេញ")}</th>
                  <th className="py-2 pr-3 font-medium">{t("Worked / planned", "ធ្វើការ / រៀបចំ")}</th><th className="py-2 pr-3 font-medium">{t("Status", "ស្ថានភាព")}</th><th className="py-2 font-medium">{canEdit ? t("Action", "សកម្មភាព") : ""}</th>
                </tr></thead>
                <tbody>
                  {shown.map((i) => (
                    <tr key={i.shiftId} className="border-b border-white/5 align-top" data-testid="att-row" data-state={i.state}>
                      <td className="py-2 pr-3">{who(i)}</td><td className="py-2 pr-3">{shiftCell(i)}</td>
                      <td className="py-2 pr-3">{timeCell(i, i.attendance && i.attendance.clockIn)}</td><td className="py-2 pr-3">{timeCell(i, i.attendance && i.attendance.clockOut)}</td>
                      <td className="py-2 pr-3">{hoursCell(i)}</td><td className="py-2 pr-3"><StateChip item={i} t={t} />{i.attendance && i.attendance.excused ? <span className="block text-[11px] text-gray-500 mt-0.5">{i.attendance.excused}</span> : null}</td>
                      <td className="py-2">{actions(i)}</td>
                    </tr>
                  ))}
                  {data && !shown.length && <tr><td colSpan={7} className="py-8 text-center text-gray-500" data-testid="att-empty">{items.length ? t("Nothing in this status.", "គ្មានអ្វីក្នុងស្ថានភាពនេះទេ។") : t("No shifts planned for this branch in this range.", "គ្មានវេនបានរៀបចំសម្រាប់សាខានេះក្នុងជួរនេះទេ។")}</td></tr>}
                </tbody>
              </table>
            </div>
            <ul className="md:hidden divide-y divide-white/5" data-testid="att-phone">
              {shown.map((i) => (
                <li key={i.shiftId} className="py-3 space-y-2" data-state={i.state}>
                  <div className="flex items-start justify-between gap-2">{who(i)}<StateChip item={i} t={t} /></div>
                  <p className="text-sm">{shiftCell(i)} <span className="text-gray-500">· {t("In", "ចូល")} {timeCell(i, i.attendance && i.attendance.clockIn)} · {t("Out", "ចេញ")} {timeCell(i, i.attendance && i.attendance.clockOut)}</span></p>
                  <p className="text-sm">{hoursCell(i)}</p>
                  {actions(i)}
                </li>
              ))}
              {data && !shown.length && <li className="py-6 text-center text-gray-500">{items.length ? t("Nothing in this status.", "គ្មានអ្វីក្នុងស្ថានភាពនេះទេ។") : t("No shifts planned for this branch in this range.", "គ្មានវេនបានរៀបចំសម្រាប់សាខានេះក្នុងជួរនេះទេ។")}</li>}
            </ul>
          </>
        )}
        <p className="text-xs text-gray-500 mt-4">{attNote("hours", t)}</p>
        <p className="text-xs text-gray-500 mt-1" data-testid="att-provisional">{attNote("provisional", t)}</p>
      </section>

      {mode === "week" && data && data.people.length > 0 && (
        <section className={card} aria-label={t("Hours per person", "ម៉ោងតាមបុគ្គល")} data-testid="att-people">
          <h3 className="font-bold mb-3">{t("Planned versus worked, per person", "ម៉ោងបានរៀបចំ ធៀបនឹងម៉ោងបានធ្វើការ តាមបុគ្គល")}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[40rem]">
              <thead className="text-xs text-gray-500"><tr className="border-b border-white/10 text-left">
                <th className="py-2 pr-3 font-medium">{t("Employee", "និយោជិត")}</th><th className="py-2 pr-3 font-medium">{t("Planned", "រៀបចំ")}</th><th className="py-2 pr-3 font-medium">{t("Worked", "ធ្វើការ")}</th><th className="py-2 pr-3 font-medium">{t("Difference", "ភាពខុសគ្នា")}</th>
                <th className="py-2 pr-3 font-medium">{t("Present", "មានវត្តមាន")}</th><th className="py-2 pr-3 font-medium">{t("Late", "យឺត")}</th><th className="py-2 pr-3 font-medium">{t("Absent", "អវត្តមាន")}</th><th className="py-2 pr-3 font-medium">{t("Incomplete", "មិនពេញលេញ")}</th><th className="py-2 font-medium">{t("Excused", "មានច្បាប់")}</th>
              </tr></thead>
              <tbody>
                {data.people.map((p) => { const e = names.get(p.employeeId); return (
                  <tr key={p.employeeId} className="border-b border-white/5" data-testid="att-person">
                    <td className="py-2 pr-3 font-semibold">{e ? displayName(e, isKhmer) : `#${p.employeeId}`}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{minutesText(p.plannedMinutes, t)}</td><td className="py-2 pr-3 whitespace-nowrap">{minutesText(p.actualMinutes, t)}</td>
                    <td className={`py-2 pr-3 whitespace-nowrap ${toneOfVariance(p.varianceMinutes)}`}>{p.plannedCountedMinutes ? varianceText(p.varianceMinutes, t) : "—"}</td>
                    <td className="py-2 pr-3">{p.counts.PRESENT}</td><td className="py-2 pr-3">{p.counts.LATE}</td><td className="py-2 pr-3">{p.counts.ABSENT}</td><td className="py-2 pr-3">{p.counts.INCOMPLETE}</td><td className="py-2">{p.counts.EXCUSED}</td>
                  </tr>); })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {dialog && dialog.type === "correct" && <CorrectionDialog t={t} isKhmer={isKhmer} item={dialog.item} now={data && data.now} onClose={() => setDialog(null)} onDone={done} />}
      {dialog && dialog.type === "excuse" && <ExcuseDialog t={t} isKhmer={isKhmer} item={dialog.item} onClose={() => setDialog(null)} onDone={done} />}
      {dialog && dialog.type === "void" && <VoidDialog t={t} isKhmer={isKhmer} item={dialog.item} onClose={() => setDialog(null)} onDone={done} />}
    </div>
  );
}
