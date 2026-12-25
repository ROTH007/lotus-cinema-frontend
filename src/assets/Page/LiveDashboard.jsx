// Live: what is happening today (Phnom Penh), in one place, for the Superadmin and for a Manager (own cinema only: the server scopes every
// part). Read-only. It shows POS sales and online bookings as two separate figures (never added), says plainly when a part is not
// available (never a fake zero) or when the data is old, and refreshes itself once a minute while the tab is visible and in use.
import React, { useEffect, useState } from "react";
import { Building2, Clapperboard, Globe, Loader2, MonitorSmartphone, RefreshCw, ShieldCheck, Store, UserCheck } from "lucide-react";
import { LiveAPI } from "../../api/client";
import { money } from "./posShared";
import { STATUS_BADGE } from "./closureShared";
import { KIOSK_STATES, loadError } from "./systemStatusShared";
import { targetFor } from "./notificationsShared";
import { SYSTEM_LEVEL, dataAgeSeconds, isOld, note, occupancyBar, screeningMeta, screeningTitle, updatedAt } from "./liveShared";
import useVisiblePoll from "./useVisiblePoll";
import { DUTY_FIGURES, dutyTone, note as hrNote } from "./overviewShared";

const card = "min-w-0 bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6"; // min-w-0: a wide table scrolls inside its card instead of widening the page
const chip = "inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold";
const link = "min-h-9 px-3 rounded-lg border border-white/15 text-xs hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";

const Unavailable = ({ t }) => <p className="mt-3 rounded-xl border border-dashed border-yellow-500/40 bg-yellow-500/5 px-3 py-3 text-sm text-yellow-200" role="status" data-testid="unavailable">{note("unavailable", t)}</p>;
const Figure = ({ label, value, sub, tone }) => (
  <div className="rounded-xl border border-white/10 bg-[#0B0E17] p-4">
    <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
    <p className={`text-2xl sm:text-3xl font-extrabold mt-1 ${tone || ""}`}>{value}</p>
    {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
  </div>
);
const Heading = ({ icon, children, id }) => <h2 id={id} className="flex items-center gap-2 text-lg font-bold">{React.createElement(icon, { className: "w-5 h-5 text-red-500", "aria-hidden": true })}{children}</h2>;
// a number that is null means "could not be read": a dash, never 0
const n = (v) => (v === null || v === undefined ? "—" : v);
const signed = (c) => (c < 0 ? `−\u00A0${money(-c)}` : money(c)); // a non-breaking space keeps the sign with its number in a narrow card

export default function LiveDashboard({ t, isKhmer, role, onGo }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const refresh = useVisiblePoll({
    ask: LiveAPI.get,
    onData: (r) => { setData(r); setError(null); setBusy(false); },
    onError: (e) => { setError(e); setBusy(false); },
    key: role,
  });
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []); // re-reads the age of the data, no request
  const go = (section) => { const to = targetFor(role, { section }); if (to && onGo) onGo(to); };
  const manual = () => { setBusy(true); refresh(); };

  const age = data ? dataAgeSeconds(data.generatedAt, now) : null;
  const old = data && isOld(age);
  const { pos, online, screenings, branches, operations, system, staff } = data || {};
  const showBranchTable = data && data.scope.allCinemas;

  return (
    <div className="space-y-5" lang={isKhmer ? "km" : "en"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-400" data-testid="live-day">
          {data ? t(`Today ${data.day} (Phnom Penh time) · updated ${updatedAt(data.generatedAt)}`, `ថ្ងៃនេះ ${data.day} (ម៉ោងភ្នំពេញ) · ធ្វើបច្ចុប្បន្នភាព ${updatedAt(data.generatedAt)}`) : t("Today, Phnom Penh time", "ថ្ងៃនេះ ម៉ោងភ្នំពេញ")}
        </p>
        <button type="button" onClick={manual} disabled={busy} className={`${link} flex items-center gap-2 text-sm`}>
          <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />{t("Refresh", "ផ្ទុកឡើងវិញ")}
        </button>
      </div>

      {error && data && <p role="status" data-testid="live-stale" className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-200">{t(`Could not refresh. Showing the data from ${updatedAt(data.generatedAt)}.`, `មិនអាចផ្ទុកឡើងវិញបានទេ។ កំពុងបង្ហាញទិន្នន័យពី ${updatedAt(data.generatedAt)}។`)} {loadError(error, t)}</p>}
      {!error && old && <p role="status" data-testid="live-old" className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-200">{t(`This data is ${Math.round((age || 0) / 60)} minutes old. It refreshes while this tab is visible and in use.`, `ទិន្នន័យនេះចាស់ ${Math.round((age || 0) / 60)} នាទី។ វាធ្វើបច្ចុប្បន្នភាពពេលផ្ទាំងនេះបង្ហាញ និងកំពុងប្រើ។`)}</p>}

      {!data && error ? (
        <div role="alert" className={`${card} text-center`}><p className="text-red-400">{loadError(error, t)}</p><button type="button" onClick={manual} className={`${link} mt-3`}>{t("Try again", "ព្យាយាមម្តងទៀត")}</button></div>
      ) : !data ? (
        <div className="flex justify-center py-16" role="status"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
      ) : (
        <div className={old || error ? "opacity-80" : ""}>
          <div className="grid gap-5 lg:grid-cols-2">
            <section aria-labelledby="live-pos" className={card} data-testid="live-pos">
              <Heading icon={Store} id="live-pos">{t("POS sales today", "ការលក់ POS ថ្ងៃនេះ")}</Heading>
              {!pos ? <Unavailable t={t} /> : (
                <>
                  <div className="grid gap-3 sm:grid-cols-3 mt-3">
                    <Figure label={t("Gross", "សរុប")} value={money(pos.grossCents)} sub={t(`${pos.salesCount} sales`, `${pos.salesCount} ការលក់`)} />
                    <Figure label={t("Refunds", "ការសងប្រាក់")} value={`−\u00A0${money(pos.refundCents)}`} tone="text-red-300" sub={t(`${pos.refundCount} completed`, `${pos.refundCount} បានបញ្ចប់`)} />
                    <Figure label={t("Net POS", "សុទ្ធ POS")} value={signed(pos.netCents)} tone={pos.netCents < 0 ? "text-red-300" : "text-emerald-300"} />
                  </div>
                  <p className="text-xs text-gray-500 mt-3">{note("pos", t)}</p>
                </>
              )}
            </section>

            <section aria-labelledby="live-online" className={card} data-testid="live-online">
              <Heading icon={Globe} id="live-online">{t("Online bookings today", "ការកក់តាមអ៊ីនធឺណិតថ្ងៃនេះ")}</Heading>
              {!online ? <Unavailable t={t} /> : (
                <>
                  <p className="text-sm text-gray-300 mt-1" data-testid="live-online-basis">{t("Paid bookings grouped by booking creation date", "ការកក់ដែលបានបង់ ដាក់ជាក្រុមតាមកាលបរិច្ឆេទបង្កើតការកក់")}</p>
                  <div className="grid gap-3 sm:grid-cols-2 mt-3">
                    <Figure label={t("Paid revenue", "ចំណូលដែលបានបង់")} value={money(online.paidCents)} tone="text-emerald-300" sub={t(`${online.paidCount} confirmed and paid`, `${online.paidCount} បានបញ្ជាក់ និងបានបង់`)} />
                    <Figure label={t("Waiting for payment", "រង់ចាំការបង់ប្រាក់")} value={money(online.pendingPayment.cents)} tone="text-amber-300" sub={t(`${online.pendingPayment.count} bookings, not revenue yet`, `${online.pendingPayment.count} ការកក់ មិនទាន់ជាចំណូល`)} />
                  </div>
                  <p className="text-xs text-gray-500 mt-3">{note("online", t)}</p>
                </>
              )}
            </section>
          </div>
          <p className="mt-3 text-xs text-gray-400 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2" data-testid="live-separate">{note("separate", t)}</p>

          <section aria-labelledby="live-screenings" className={`${card} mt-5`} data-testid="live-screenings">
            <Heading icon={Clapperboard} id="live-screenings">{t("Screenings today", "ការបញ្ចាំងថ្ងៃនេះ")}</Heading>
            {!screenings ? <Unavailable t={t} /> : screenings.list.length === 0 ? (
              <p className="text-sm text-gray-400 mt-3">{t("No screenings are scheduled for today.", "គ្មានការបញ្ចាំងដែលបានកំណត់សម្រាប់ថ្ងៃនេះទេ។")}</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2 mt-3">
                  {[["STARTED", screenings.started], ["UPCOMING", screenings.upcoming], ["ENDED", screenings.ended]].map(([s, c]) => <span key={s} className={`${chip} ${screeningMeta(s).cls}`}>{t(screeningMeta(s).en, screeningMeta(s).km)} · {c}</span>)}
                </div>
                <div className="overflow-x-auto mt-3">
                  <table className="w-full text-sm min-w-[34rem]">
                    <caption className="sr-only">{t("Screenings today", "ការបញ្ចាំងថ្ងៃនេះ")}</caption>
                    <thead className="text-xs text-gray-500"><tr className="border-b border-white/10 text-left">
                      <th className="py-2 pr-3 font-semibold">{t("Time", "ម៉ោង")}</th><th className="py-2 pr-3 font-semibold">{t("Movie", "ភាពយន្ត")}</th><th className="py-2 pr-3 font-semibold">{t("Hall", "សាល")}</th>
                      <th className="py-2 pr-3 font-semibold">{t("Seats sold", "កៅអីលក់បាន")}</th><th className="py-2 font-semibold">{t("State", "ស្ថានភាព")}</th></tr></thead>
                    <tbody>
                      {screenings.list.map((s) => (
                        <tr key={s.id} className="border-b border-white/5">
                          <td className="py-2 pr-3 font-semibold whitespace-nowrap">{s.startTime}</td>
                          <td className="py-2 pr-3">{screeningTitle(s, isKhmer)}</td>
                          <td className="py-2 pr-3 text-gray-400 whitespace-nowrap">{s.hall}</td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            <span className="inline-block w-24 h-2 rounded bg-white/10 align-middle mr-2" aria-hidden="true"><span className={`block h-2 rounded ${occupancyBar(s.occupancyPct)}`} style={{ width: `${s.occupancyPct}%` }} /></span>
                            {s.sold}/{s.total} · {s.occupancyPct}%
                          </td>
                          <td className="py-2"><span className={`${chip} ${screeningMeta(s.state).cls}`}>{t(screeningMeta(s.state).en, screeningMeta(s.state).km)}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {screenings.truncated && <p className="text-xs text-gray-500 mt-2">{note("screeningsLimit", t)}</p>}
              </>
            )}
          </section>

          <section aria-labelledby="live-staff" className={`${card} mt-5`} data-testid="live-staff">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Heading icon={UserCheck} id="live-staff">{t("Staff on duty", "បុគ្គលិកកំពុងធ្វើការ")}</Heading>
              {targetFor(role, { section: "HR_STAFF" }) && <button type="button" onClick={() => go("HR_STAFF")} className={link} data-testid="live-staff-open">{t("Open HR", "បើក HR")}</button>}
            </div>
            {!staff ? <Unavailable t={t} /> : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
                  {DUTY_FIGURES.filter(([k]) => ["onDuty", "notArrived", "late", "incomplete"].includes(k)).map(([k, en, km]) => <Figure key={k} label={t(en, km)} value={staff[k]} tone={dutyTone(k, staff[k])} />)}
                </div>
                {showBranchTable && staff.byBranch.length > 0 && (
                  <div className="overflow-x-auto mt-3">
                    <table className="w-full text-sm min-w-[22rem]">
                      <caption className="sr-only">{t("Staff on duty by branch", "បុគ្គលិកកំពុងធ្វើការតាមសាខា")}</caption>
                      <thead className="text-xs text-gray-500"><tr className="border-b border-white/10 text-left"><th className="py-2 pr-3 font-semibold">{t("Branch", "សាខា")}</th><th className="py-2 pr-3 font-semibold text-right">{t("On duty", "កំពុងធ្វើការ")}</th><th className="py-2 pr-3 font-semibold text-right">{t("Not arrived", "មិនទាន់មកដល់")}</th><th className="py-2 font-semibold text-right">{t("Late", "យឺត")}</th></tr></thead>
                      <tbody>{staff.byBranch.map((r) => { const b = (branches || []).find((x) => x.cinemaId === r.cinemaId); return (
                        <tr key={r.cinemaId} className="border-b border-white/5"><td className="py-2 pr-3">{b ? (isKhmer ? b.nameKm || b.name : b.name) : t(`Branch ${r.cinemaId}`, `សាខា ${r.cinemaId}`)}</td><td className="py-2 pr-3 text-right">{r.onDuty}</td><td className="py-2 pr-3 text-right">{r.notArrived}</td><td className="py-2 text-right">{r.late}</td></tr>); })}</tbody>
                    </table>
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-3">{hrNote("onDuty", t)}</p>
              </>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-2 mt-5">
            <section aria-labelledby="live-branches" className={card} data-testid="live-branches">
              <Heading icon={Building2} id="live-branches">{showBranchTable ? t("Branches", "សាខា") : t("Your branch", "សាខារបស់អ្នក")}</Heading>
              {!branches ? <Unavailable t={t} /> : branches.length === 0 ? <p className="text-sm text-gray-400 mt-3">{t("No branch to show.", "គ្មានសាខាត្រូវបង្ហាញទេ។")}</p> : (
                <div className="overflow-x-auto mt-3">
                  <table className="w-full text-sm min-w-[24rem]">
                    <caption className="sr-only">{t("Branches today", "សាខាថ្ងៃនេះ")}</caption>
                    <thead className="text-xs text-gray-500"><tr className="border-b border-white/10 text-left"><th className="py-2 pr-3 font-semibold">{t("Branch", "សាខា")}</th><th className="py-2 pr-3 font-semibold">{t("Status", "ស្ថានភាព")}</th>
                      <th className="py-2 pr-3 font-semibold text-right">{t("POS net", "សុទ្ធ POS")}</th><th className="py-2 font-semibold text-right">{t("Online paid", "អនឡាញបានបង់")}</th></tr></thead>
                    <tbody>
                      {branches.map((b) => {
                        const st = STATUS_BADGE[b.status] || STATUS_BADGE.ACTIVE;
                        return (
                          <tr key={b.cinemaId} className="border-b border-white/5">
                            <td className="py-2 pr-3 font-semibold">{isKhmer ? b.nameKm || b.name : b.name}</td>
                            <td className="py-2 pr-3"><span className={`${chip} border-transparent ${st.cls}`}>{t(st.en, st.km)}</span></td>
                            <td className="py-2 pr-3 text-right">{b.posNetCents === null ? "—" : signed(b.posNetCents)}</td>
                            <td className="py-2 text-right">{b.onlinePaidCents === null ? "—" : money(b.onlinePaidCents)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section aria-labelledby="live-ops" className={card} data-testid="live-ops">
              <Heading icon={MonitorSmartphone} id="live-ops">{t("Operations", "ប្រតិបត្តិការ")}</Heading>
              {!operations ? <Unavailable t={t} /> : (
                <div className="space-y-4 mt-3 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-400">{t("Kiosks", "ម៉ាស៊ីនសេវាខ្លួនឯង")}</p>
                    {!operations.kiosks ? <Unavailable t={t} /> : (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {[["ONLINE", "online"], ["STALE", "stale"], ["OFFLINE", "offline"], ["UNKNOWN", "unknown"], ["LOCKED", "locked"]].map(([s, k]) => (
                          <span key={s} className={`${chip} ${KIOSK_STATES[s].cls}`}>{t(KIOSK_STATES[s].en, KIOSK_STATES[s].km)} · {n(operations.kiosks[k])}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-400">{t("Tills (last request)", "ម៉ាស៊ីនលក់ (សំណើចុងក្រោយ)")}</p>
                    <p className="mt-1">{t(`${operations.tills.active} active · ${operations.tills.idle} idle · ${operations.tills.quiet} quiet`, `សកម្ម ${operations.tills.active} · ទំនេរ ${operations.tills.idle} · ស្ងៀម ${operations.tills.quiet}`)}</p>
                    <p className="text-xs text-gray-500 mt-1">{note("tills", t)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-400">{t("Waiting for a decision", "កំពុងរង់ចាំការសម្រេច")}</p>
                    {!pos ? <Unavailable t={t} /> : (
                      <ul className="mt-1 space-y-1">
                        <li className="flex items-center justify-between gap-2"><span>{t(`${pos.waiting.voidRequests} void request(s)`, `សំណើលុប ${pos.waiting.voidRequests}`)}{pos.waiting.approvedNotRefunded > 0 && <span className="text-gray-400"> · {t(`${pos.waiting.approvedNotRefunded} approved, cash not yet returned`, `${pos.waiting.approvedNotRefunded} បានយល់ព្រម ប្រាក់មិនទាន់សង`)}</span>}</span>
                          {targetFor(role, { section: "POS_VOIDS" }) && <button type="button" onClick={() => go("POS_VOIDS")} className={link}>{t("Open", "បើក")}</button>}</li>
                        {operations.closureRequestsWaiting !== undefined && (
                          <li className="flex items-center justify-between gap-2"><span>{operations.closureRequestsWaiting === null ? <span className="text-yellow-200">{t("Branch requests: not available", "សំណើសាខា៖ មិនអាចមើលបាន")}</span> : t(`${operations.closureRequestsWaiting} branch request(s)`, `សំណើសាខា ${operations.closureRequestsWaiting}`)}</span>
                            {targetFor(role, { section: "CLOSURES" }) && <button type="button" onClick={() => go("CLOSURES")} className={link}>{t("Open", "បើក")}</button>}</li>
                        )}
                      </ul>
                    )}
                  </div>
                  {system !== undefined && (
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-400">{t("System", "ប្រព័ន្ធ")}</p>
                      {system === null ? <Unavailable t={t} /> : (
                        <p className="mt-1 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-gray-400" aria-hidden="true" /><span className={`${chip} ${SYSTEM_LEVEL[system.level].cls}`}>{t(SYSTEM_LEVEL[system.level].en, SYSTEM_LEVEL[system.level].km)}</span>
                            {system.warnings > 0 && <span className="text-gray-400">{t(`${system.warnings} warning(s)`, `ការព្រមាន ${system.warnings}`)}</span>}</span>
                          {targetFor(role, { section: "SYSTEM_STATUS" }) && <button type="button" onClick={() => go("SYSTEM_STATUS")} className={link}>{t("System Status", "ស្ថានភាពប្រព័ន្ធ")}</button>}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
