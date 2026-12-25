// HR-5a: the HR Overview. Read-only, one request, refreshed by the shared poller while the tab is visible. HR and Superadmin see every part; a manager sees their own branch's
// roster-tier figures (the server decides: this screen only shows what arrives). A part the server could not read is "not available", never 0. Counts only: no name, phone or photo.
import React, { useEffect, useState } from "react";
import { Activity, AlertTriangle, Loader2, RefreshCw, ScanLine, UserCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { HrAPI } from "../../api/client";
import useVisiblePoll from "./useVisiblePoll";
import { loadError } from "./systemStatusShared";
import { dataAgeSeconds, isOld, note as liveNote, updatedAt } from "./liveShared";
import { STATE_ORDER, minutesText, stateLabel, stateTone, toneOfVariance, varianceText } from "./attendanceShared";
import { DEPARTMENTS, TYPES, label } from "./hrShared";
import { DUTY_FIGURES, ON_DUTY_ZERO, attentionRows, branchLabel, branchRows, dutyTone, n, note, scannerTotal } from "./overviewShared";
import { SCANNER_PATH } from "./scanShared";

const card = "min-w-0 bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6";
const chip = "inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold";
const link = "min-h-9 px-3 rounded-lg border border-white/15 text-xs font-semibold hover:bg-white/5 inline-flex items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";
const th = "py-2 pr-3 font-semibold text-right first:text-left";
const td = "py-2 pr-3 text-right first:text-left";

const Unavailable = ({ t }) => <p className="mt-3 rounded-xl border border-dashed border-yellow-500/40 bg-yellow-500/5 px-3 py-3 text-sm text-yellow-200" role="status" data-testid="unavailable">{liveNote("unavailable", t)}</p>;
const Figure = ({ label: l, value, sub, tone, testid, small }) => (
  <div className="rounded-xl border border-white/10 bg-[#0B0E17] p-4" data-testid={testid}>
    <p className="text-xs uppercase tracking-wide text-gray-400">{l}</p>
    <p className={`${small ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"} font-extrabold mt-1 ${tone || ""}`}>{value}</p>
    {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
  </div>
);
const Heading = ({ icon, id, children }) => <h2 id={id} className="flex items-center gap-2 text-lg font-bold">{React.createElement(icon, { className: "w-5 h-5 text-red-500", "aria-hidden": true })}{children}</h2>;
const Table = ({ caption, head, children, min = "28rem" }) => (
  <div className="overflow-x-auto mt-3"><table className="w-full text-sm" style={{ minWidth: min }}><caption className="sr-only">{caption}</caption>
    <thead className="text-xs text-gray-500"><tr className="border-b border-white/10">{head.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
);

export default function HrOverview({ t, isKhmer, role, onGo }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const refresh = useVisiblePoll({ ask: HrAPI.overview, onData: (r) => { setData(r); setError(null); setBusy(false); }, onError: (e) => { setError(e); setBusy(false); }, key: role });
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  const manual = () => { setBusy(true); refresh(); };

  const age = data ? dataAgeSeconds(data.generatedAt, now) : null;
  const old = data && isOld(age);
  const priv = !!(data && data.scope.private);
  const { workforce: wf, onDuty, attendance, attention, scanner, branches, unavailable } = data || {};
  const nm = (id) => branchLabel(branches, id, t, isKhmer);
  const dutyRows = onDuty ? branchRows(branches, onDuty.byBranch, ON_DUTY_ZERO) : [];
  const attRows = attendance ? branchRows(branches, attendance.byBranch, { today: { shifts: 0 }, week: { shifts: 0, people: 0, counts: {}, plannedMinutes: 0, actualMinutes: 0, varianceMinutes: 0 } }) : [];
  const wfRows = wf ? branchRows(branches, wf.byBranch, { current: 0, active: 0, onLeave: 0 }) : [];

  return (
    <div className="hr-ui space-y-5" lang={isKhmer ? "km" : "en"} data-testid="hr-overview">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-400" data-testid="overview-day">{data ? t(`Today ${data.day} (Phnom Penh time) · updated ${updatedAt(data.generatedAt)}`, `ថ្ងៃនេះ ${data.day} (ម៉ោងភ្នំពេញ) · ធ្វើបច្ចុប្បន្នភាព ${updatedAt(data.generatedAt)}`) : ""}</p>
        <button type="button" onClick={manual} disabled={busy} className={`${link} gap-2 text-sm`}><RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />{t("Refresh", "ផ្ទុកឡើងវិញ")}</button>
      </div>
      {error && data && <p role="status" data-testid="overview-stale" className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-200">{t(`Could not refresh. Showing the data from ${updatedAt(data.generatedAt)}.`, `មិនអាចផ្ទុកឡើងវិញបានទេ។ កំពុងបង្ហាញទិន្នន័យពី ${updatedAt(data.generatedAt)}។`)}</p>}
      {!error && old && <p role="status" data-testid="overview-old" className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-200">{t(`This data is ${Math.round((age || 0) / 60)} minutes old.`, `ទិន្នន័យនេះចាស់ ${Math.round((age || 0) / 60)} នាទី។`)}</p>}
      {data && unavailable.length > 0 && <p className="text-xs text-yellow-200/80" data-testid="overview-partial">{note("partial", t)}</p>}

      {!data && error ? (
        <div role="alert" className={`${card} text-center`}><p className="text-red-400">{loadError(error, t)}</p><button type="button" onClick={manual} className={`${link} mt-3`}>{t("Try again", "ព្យាយាមម្តងទៀត")}</button></div>
      ) : !data ? (
        <div className="flex justify-center py-16" role="status"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
      ) : (
        <div className={`space-y-5 ${old || error ? "opacity-80" : ""}`}>
          <section aria-labelledby="ov-duty" className={card} data-testid="ov-duty">
            <Heading icon={UserCheck} id="ov-duty">{t("Staff on duty now", "បុគ្គលិកកំពុងធ្វើការឥឡូវនេះ")}</Heading>
            {!onDuty ? <Unavailable t={t} /> : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mt-3">
                  {DUTY_FIGURES.map(([k, en, km]) => <Figure key={k} label={t(en, km)} value={n(onDuty[k])} tone={dutyTone(k, onDuty[k])} testid={`duty-${k}`} />)}
                </div>
                <Table caption={t("Staff on duty by branch", "បុគ្គលិកកំពុងធ្វើការតាមសាខា")} min="34rem" head={[t("Branch", "សាខា"), t("On duty", "កំពុងធ្វើការ"), t("Not arrived", "មិនទាន់មកដល់"), t("Later today", "ពេលក្រោយ"), t("Finished", "បានចប់"), t("Late", "យឺត"), t("Incomplete", "មិនពេញលេញ")]}>
                  {dutyRows.map((r) => (
                    <tr key={r.cinemaId} className="border-b border-white/5" data-testid={`duty-row-${r.cinemaId}`}>
                      <td className={`${td} font-semibold`}>{nm(r.cinemaId)}</td><td className={`${td} ${dutyTone("onDuty", r.onDuty)}`}>{r.onDuty}</td><td className={`${td} ${dutyTone("notArrived", r.notArrived)}`}>{r.notArrived}</td>
                      <td className={td}>{r.later}</td><td className={td}>{r.finished}</td><td className={`${td} ${dutyTone("late", r.late)}`}>{r.late}</td><td className={`${td} ${dutyTone("incomplete", r.incomplete)}`}>{r.incomplete}</td>
                    </tr>
                  ))}
                </Table>
                <p className="text-xs text-gray-500 mt-3">{note("onDuty", t)}</p>
                {onDuty.incomplete > 0 && <p className="text-xs text-gray-500 mt-1">{note("incomplete", t)}</p>}
              </>
            )}
          </section>

          <div className={`grid gap-5 ${priv ? "xl:grid-cols-2" : ""}`}>
            <section aria-labelledby="ov-workforce" className={card} data-testid="ov-workforce">
              <Heading icon={Users} id="ov-workforce">{t("Workforce", "កម្លាំងពលកម្ម")}</Heading>
              {!wf ? <Unavailable t={t} /> : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                    <Figure label={t("Current staff", "បុគ្គលិកបច្ចុប្បន្ន")} value={wf.current} testid="wf-current" />
                    <Figure label={t("Active", "កំពុងធ្វើការ")} value={wf.active} />
                    <Figure label={t("On leave", "ឈប់សម្រាក")} value={wf.onLeave} />
                    {priv && <Figure label={t("Head office", "ការិយាល័យកណ្ដាល")} value={wf.headOffice} />}
                  </div>
                  <Table caption={t("Current staff by branch", "បុគ្គលិកបច្ចុប្បន្នតាមសាខា")} min="22rem" head={[t("Branch", "សាខា"), t("Current", "បច្ចុប្បន្ន"), t("On leave", "ឈប់សម្រាក")]}>
                    {wfRows.map((r) => <tr key={r.cinemaId} className="border-b border-white/5"><td className={`${td} font-semibold`}>{nm(r.cinemaId)}</td><td className={td}>{r.current}</td><td className={td}>{r.onLeave}</td></tr>)}
                  </Table>
                  <div className="mt-4"><p className="text-xs uppercase tracking-wide text-gray-400">{t("By department", "តាមផ្នែក")}</p>
                    <div className="flex flex-wrap gap-2 mt-2">{Object.entries(wf.byDepartment).sort((a, b) => b[1] - a[1]).map(([k, v]) => <span key={k} className={`${chip} border-white/15 bg-white/5`}>{label(DEPARTMENTS, k, t)} · {v}</span>)}{Object.keys(wf.byDepartment).length === 0 && <span className="text-sm text-gray-400">—</span>}</div></div>
                  {priv && wf.byType && <div className="mt-4"><p className="text-xs uppercase tracking-wide text-gray-400">{t("By employment type", "តាមប្រភេទការងារ")}</p>
                    <div className="flex flex-wrap gap-2 mt-2">{Object.entries(wf.byType).map(([k, v]) => <span key={k} className={`${chip} border-white/15 bg-white/5`}>{label(TYPES, k, t)} · {v}</span>)}</div></div>}
                  {priv && wf.lifecycle && (
                    <div className="mt-4" data-testid="wf-lifecycle"><p className="text-xs uppercase tracking-wide text-gray-400">{t(`Last 30 days (since ${wf.lifecycle.sinceDay})`, `៣០ ថ្ងៃចុងក្រោយ (ចាប់ពី ${wf.lifecycle.sinceDay})`)}</p>
                      <div className="grid grid-cols-3 gap-3 mt-2"><Figure label={t("Hired", "បានជួល")} value={wf.lifecycle.hired} /><Figure label={t("Ended", "បានបញ្ចប់")} value={wf.lifecycle.ended} /><Figure label={t("Transfers", "ផ្ទេរសាខា")} value={wf.lifecycle.transfers} /></div>
                      <p className="text-xs text-gray-500 mt-2">{t(`${wf.endedTotal} ended employment(s) in all.`, `ការងារដែលបានបញ្ចប់សរុប ${wf.endedTotal}។`)}</p></div>
                  )}
                  <p className="text-xs text-gray-500 mt-3">{note("workforce", t)}</p>
                </>
              )}
            </section>
            {priv && (
              <section aria-labelledby="ov-attention" className={card} data-testid="ov-attention">
                <Heading icon={AlertTriangle} id="ov-attention">{t("Needs attention", "ត្រូវការការយកចិត្តទុកដាក់")}</Heading>
                {!attention ? <Unavailable t={t} /> : (
                  <ul className="mt-3 divide-y divide-white/5">
                    {attentionRows(attention, t, branches, isKhmer).map((r) => (
                      <li key={r.key} className="py-3 flex flex-wrap items-center justify-between gap-2" data-testid={`attn-${r.key}`}>
                        <span className="min-w-0 text-sm">{r.label}{r.names && r.names.length > 0 && <span className="block text-xs text-gray-400 mt-0.5">{r.names.join(" · ")}</span>}</span>
                        <span className="flex items-center gap-2">
                          {r.value === null ? <span className="text-xs text-yellow-200" data-testid={`attn-${r.key}-na`}>{t("Not available", "មិនអាចមើលបាន")}</span> : <span className={`text-xl font-extrabold ${r.bad ? "text-amber-300" : "text-emerald-300"}`}>{r.value}</span>}
                          {r.go && r.value > 0 && onGo && <button type="button" className={link} onClick={() => onGo(r.go)}>{t("Open", "បើក")}</button>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>

          <section aria-labelledby="ov-attendance" className={card} data-testid="ov-attendance">
            <Heading icon={Activity} id="ov-attendance">{t("Attendance and shifts", "វត្តមាន និងវេនការងារ")}</Heading>
            {!attendance ? <Unavailable t={t} /> : (
              <>
                <p className="mt-3 text-xs uppercase tracking-wide text-gray-400">{t(`Today · ${attendance.total.today.shifts} shift(s), ${attendance.total.today.people} people`, `ថ្ងៃនេះ · ${attendance.total.today.shifts} វេន មនុស្ស ${attendance.total.today.people}`)}</p>
                <div className="flex flex-wrap gap-2 mt-2" data-testid="att-today">
                  {STATE_ORDER.filter((s) => attendance.total.today.counts[s] > 0).map((s) => <span key={s} className={`${chip} ${stateTone(s)}`}>{stateLabel(s, t)} · {attendance.total.today.counts[s]}</span>)}
                  {attendance.total.today.shifts === 0 && <span className="text-sm text-gray-400">{t("No shift planned today.", "គ្មានវេនបានគ្រោងថ្ងៃនេះទេ។")}</span>}
                </div>
                <p className="mt-4 text-xs uppercase tracking-wide text-gray-400">{t(`Last 7 days (${attendance.from} to ${attendance.to})`, `៧ ថ្ងៃចុងក្រោយ (${attendance.from} ដល់ ${attendance.to})`)}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-2">
                  <Figure label={t("Planned", "បានគ្រោង")} value={minutesText(attendance.total.week.plannedMinutes, t)} small testid="att-planned" />
                  <Figure label={t("Worked", "បានធ្វើការ")} value={minutesText(attendance.total.week.actualMinutes, t)} small testid="att-worked" />
                  <Figure label={t("Difference", "ភាពខុសគ្នា")} value={varianceText(attendance.total.week.varianceMinutes, t) || "—"} small tone={toneOfVariance(attendance.total.week.varianceMinutes)} sub={t("complete records only", "តែកំណត់ត្រាពេញលេញ")} />
                </div>
                <div className="flex flex-wrap gap-2 mt-3" data-testid="att-week">
                  {STATE_ORDER.filter((s) => attendance.total.week.counts[s] > 0).map((s) => <span key={s} className={`${chip} ${stateTone(s)}`}>{stateLabel(s, t)} · {attendance.total.week.counts[s]}</span>)}
                </div>
                <Table caption={t("Shifts in the last 7 days by branch", "វេនក្នុង ៧ ថ្ងៃចុងក្រោយតាមសាខា")} min="32rem" head={[t("Branch", "សាខា"), t("Shifts", "វេន"), t("Planned", "បានគ្រោង"), t("Worked", "បានធ្វើការ"), t("Late", "យឺត"), t("Absent", "អវត្តមាន"), t("Incomplete", "មិនពេញលេញ")]}>
                  {attRows.map((r) => (
                    <tr key={r.cinemaId} className="border-b border-white/5"><td className={`${td} font-semibold`}>{nm(r.cinemaId)}</td><td className={td}>{r.week.shifts}</td><td className={td}>{minutesText(r.week.plannedMinutes, t)}</td><td className={td}>{minutesText(r.week.actualMinutes, t)}</td>
                      <td className={td}>{r.week.counts.LATE || 0}</td><td className={td}>{r.week.counts.ABSENT || 0}</td><td className={td}>{r.week.counts.INCOMPLETE || 0}</td></tr>
                  ))}
                </Table>
                <p className="text-xs text-gray-500 mt-3">{note("attendance", t)}</p>
              </>
            )}
          </section>

          {priv && (
            <section aria-labelledby="ov-scanner" className={card} data-testid="ov-scanner">
              <Heading icon={ScanLine} id="ov-scanner">{t("Staff scanner today", "ម៉ាស៊ីនស្កេនបុគ្គលិកថ្ងៃនេះ")}</Heading>
              {!scanner ? <Unavailable t={t} /> : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                    <Figure label={t("Checked in", "បានចូល")} value={scanner.recordedIn} testid="scan-in" /><Figure label={t("Checked out", "បានចេញ")} value={scanner.recordedOut} />
                    <Figure label={t("Cards not valid", "ប័ណ្ណមិនត្រឹមត្រូវ")} value={scanner.notValid} tone={scanner.notValid > 0 ? "text-amber-300" : ""} />
                    <Figure label={t("Confirmations refused", "ការបញ្ជាក់ត្រូវបានបដិសេធ")} value={scanner.refused} /><Figure label={t("Nothing to record", "គ្មានអ្វីត្រូវកត់")} value={scanner.nothingToRecord} />
                    <Figure label={t("All scans", "ការស្កេនសរុប")} value={n(scannerTotal(scanner))} />
                  </div>
                  <p className="text-xs text-gray-500 mt-3">{note("scanner", t)}</p>
                </>
              )}
              <Link to={SCANNER_PATH} className={`${link} mt-4 gap-2`} data-testid="ov-scanner-link"><ScanLine className="w-4 h-4" aria-hidden="true" />{t("Open the staff scanner", "បើកម៉ាស៊ីនស្កេនបុគ្គលិក")}</Link>
            </section>
          )}
          <p className="text-xs text-gray-500">{note("figures", t)}</p>
        </div>
      )}
    </div>
  );
}
