// Superadmin → System Status. Read-only. Every figure comes from GET /api/ops/summary (Superadmin only; the server checks the role).
// It says plainly which numbers live in the server's memory and reset on a restart, and what "online" and "active" do and do not mean.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Cpu, Database, Info, Loader2, MonitorSmartphone, RefreshCw, ShieldAlert, Store, XCircle } from "lucide-react";
import { OpsAPI } from "../../api/client";
import TelegramPanel from "./TelegramPanel";
import {
  ACTIVITY_NOTE, ATTENTION, CONNECTION_NOTE, PROCESS_NOTE, REFRESH_MS, SEVERITY, TONE, age, eventName, healthChecks, kioskState, loadError, ms, overallTone, pct, tillActivity, uptime,
} from "./systemStatusShared";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6";
const h2 = "text-base font-semibold flex items-center gap-2";
const th = "py-2 pr-3 font-medium text-left";
const chip = "inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold";

function Stat({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-xl font-semibold mt-1 tabular-nums">{value}</p>
      {sub ? <p className="text-xs text-gray-500 mt-0.5">{sub}</p> : null}
    </div>
  );
}

function Note({ children }) {
  return (
    <p className="flex gap-2 text-xs text-gray-400 leading-relaxed">
      <Info className="w-4 h-4 flex-none mt-0.5 text-gray-500" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

const ToneIcon = ({ tone }) => (tone === "ok" ? <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> : tone === "bad" ? <XCircle className="w-5 h-5" aria-hidden="true" /> : tone === "warn" ? <AlertTriangle className="w-5 h-5" aria-hidden="true" /> : <Info className="w-5 h-5" aria-hidden="true" />);

export default function SystemStatus({ t, isKhmer }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null); // the last failed refresh
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(null); // when `data` was received (the browser's clock)
  const timer = useRef(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const d = await OpsAPI.summary();
      setData(d);
      setAt(Date.now());
      setError(null);
    } catch (e) {
      setError(e); // the data on screen stays, marked as old
    } finally {
      setBusy(false);
      setLoading(false);
    }
  }, []);

  // refresh every 30 seconds, but not while the tab is hidden (nobody is looking, and the server counts every request)
  useEffect(() => {
    load();
    const tick = () => { if (!document.hidden) load(); };
    timer.current = setInterval(tick, REFRESH_MS);
    const vis = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(timer.current); document.removeEventListener("visibilitychange", vis); };
  }, [load]);

  // "x seconds ago" for the data on screen keeps counting between refreshes
  const [, force] = useState(0);
  useEffect(() => { const i = setInterval(() => force((n) => n + 1), 5000); return () => clearInterval(i); }, []);
  const received = at ? Math.round((Date.now() - at) / 1000) : null;

  if (loading)
    return (
      <div className="flex justify-center py-20" role="status">
        <Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} />
      </div>
    );

  if (!data)
    return (
      <div className={`${card} text-center space-y-4`} role="alert">
        <XCircle className="w-8 h-8 mx-auto text-red-400" aria-hidden="true" />
        <p className="text-sm text-gray-200 max-w-xl mx-auto">{loadError(error, t)}</p>
        <button type="button" onClick={load} disabled={busy} className="min-h-11 px-4 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-500 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
          {t("Try again", "ព្យាយាមម្ដងទៀត")}
        </button>
      </div>
    );

  const checks = healthChecks(data.health);
  const tone = overallTone(data.health);
  const http = data.http;
  const sec = data.security;
  const k = data.kiosks;

  return (
    <div className="space-y-5" lang={isKhmer ? "km" : "en"}>
      {/* header: overall state, freshness, refresh */}
      <div className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center gap-3 ${TONE[tone]}`}>
        <ToneIcon tone={tone} />
        <div className="flex-1 min-w-[12rem]">
          <p className="font-semibold text-white">
            {tone === "ok" ? t("The system is answering", "ប្រព័ន្ធកំពុងឆ្លើយតប") : tone === "warn" ? t("Something needs a look", "មានអ្វីត្រូវពិនិត្យ") : t("A problem was found", "រកឃើញបញ្ហា")}
          </p>
          <p className="text-xs text-gray-300" role="status" aria-live="polite">
            {t("Updated", "ធ្វើបច្ចុប្បន្នភាព")} {age(received, t)} · {t("refreshes every 30 s while this tab is open", "ផ្ទុកឡើងវិញរៀងរាល់ ៣០ វិនាទី ពេលផ្ទាំងនេះបើក")}
          </p>
        </div>
        <button type="button" onClick={load} disabled={busy} className="min-h-11 px-4 rounded-xl text-sm font-semibold border border-white/15 text-white hover:bg-white/10 disabled:opacity-50 inline-flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
          <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />
          {t("Refresh", "ផ្ទុកឡើងវិញ")}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-yellow-500/30 bg-yellow-500/5 text-yellow-300 text-sm p-3">
          {t("Could not refresh:", "មិនអាចផ្ទុកឡើងវិញបាន៖")} {loadError(error, t)} {t("The figures below are from", "តួលេខខាងក្រោមមកពី")} {age(received, t)}.
        </p>
      )}

      <Note>{t(PROCESS_NOTE[0], PROCESS_NOTE[1])}</Note>

      {/* health */}
      <section aria-labelledby="ss-health" className={card}>
        <h2 id="ss-health" className={h2}><Activity className="w-5 h-5 text-red-500" aria-hidden="true" />{t("Health", "សុខភាពប្រព័ន្ធ")}</h2>
        <div className="grid gap-3 mt-4 sm:grid-cols-2 lg:grid-cols-4">
          {checks.map((c) => (
            <div key={c.key} className={`rounded-xl border p-3 ${TONE[c.tone]}`}>
              <p className="text-xs text-gray-300">{t(...c.title)}</p>
              <p className="font-semibold mt-1 flex items-center gap-2"><ToneIcon tone={c.tone} /><span className="text-white">{t(...c.text)}</span></p>
              {c.key === "db" && <p className="text-xs text-gray-400 mt-1">{t("Last round trip", "ពេលឆ្លើយតបចុងក្រោយ")}: {ms(c.extra)}</p>}
            </div>
          ))}
          <div className="rounded-xl border border-white/10 bg-black/20 p-3">
            <p className="text-xs text-gray-400">{t("Server", "ម៉ាស៊ីនមេ")}</p>
            <p className="font-semibold mt-1 tabular-nums">{t("Up", "ដំណើរការ")} {uptime(data.scope.uptimeSeconds, t)}</p>
            <p className="text-xs text-gray-500 mt-1">{t("Version", "កំណែ")} {data.health.version} · {t("started", "ចាប់ផ្ដើម")} {new Date(data.scope.startedAt).toLocaleString()}</p>
          </div>
        </div>
      </section>

      {/* requests */}
      <section aria-labelledby="ss-http" className={card}>
        <h2 id="ss-http" className={h2}><Cpu className="w-5 h-5 text-red-500" aria-hidden="true" />{t("Requests and speed", "សំណើ និងល្បឿន")}</h2>
        <p className="text-xs text-gray-400 mt-1">{t(`Last ${http.windowMinutes} minutes, this server process only`, `${http.windowMinutes} នាទីចុងក្រោយ ដំណើរការម៉ាស៊ីនមេនេះប៉ុណ្ណោះ`)}</p>
        <div className="grid gap-3 mt-4 grid-cols-2 lg:grid-cols-4">
          <Stat label={t("Requests", "សំណើ")} value={http.requests} />
          <Stat label={t("Server errors (5xx)", "កំហុសម៉ាស៊ីនមេ (5xx)")} value={`${http.serverErrors} · ${pct(http.errorRatePct)}`} sub={`${t("Refused or invalid (4xx)", "បដិសេធ ឬមិនត្រឹមត្រូវ (4xx)")}: ${http.clientErrors}`} />
          <Stat label={t("Typical time (median)", "ពេលធម្មតា (មធ្យម)")} value={ms(http.latency.p50Ms)} sub={t("approximate", "ប្រហែល")} />
          <Stat label={t("Slowest 5% (p95)", "យឺតបំផុត ៥% (p95)")} value={ms(http.latency.p95Ms)} sub={t("approximate", "ប្រហែល")} />
        </div>
        {http.groups.length > 0 ? (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm min-w-[28rem]">
              <caption className="sr-only">{t("Requests by part of the API", "សំណើតាមផ្នែកនៃ API")}</caption>
              <thead className="text-xs text-gray-500"><tr className="border-b border-white/10"><th className={th}>{t("Part", "ផ្នែក")}</th><th className={th}>{t("Requests", "សំណើ")}</th><th className={th}>{t("Server errors", "កំហុសម៉ាស៊ីនមេ")}</th><th className={th}>p95</th></tr></thead>
              <tbody>
                {http.groups.map((g) => (
                  <tr key={g.group} className="border-b border-white/5">
                    <td className="py-2 pr-3 font-mono text-xs">/api/{g.group}</td>
                    <td className="py-2 pr-3 tabular-nums">{g.requests}</td>
                    <td className={`py-2 pr-3 tabular-nums ${g.serverErrors ? "text-red-400" : "text-gray-400"}`}>{g.serverErrors}</td>
                    <td className="py-2 pr-3 tabular-nums">{ms(g.p95Ms)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-500 mt-4">{t("No requests counted yet since this server started (or in the last 15 minutes).", "មិនទាន់មានសំណើរាប់ចាប់តាំងពីម៉ាស៊ីនមេចាប់ផ្ដើម (ឬក្នុង ១៥ នាទីចុងក្រោយ)។")}</p>
        )}
        <p className="text-xs text-gray-500 mt-3">{t(`Unhandled errors since start: ${http.unhandledErrorsSinceStart}`, `កំហុសមិនបានចាត់ចែងចាប់តាំងពីចាប់ផ្ដើម៖ ${http.unhandledErrorsSinceStart}`)}{http.lastUnhandledErrorAgeSeconds !== null ? ` · ${t("last", "ចុងក្រោយ")} ${age(http.lastUnhandledErrorAgeSeconds, t)}` : ""}</p>
      </section>

      {/* resources */}
      <section aria-labelledby="ss-res" className={card}>
        <h2 id="ss-res" className={h2}><Database className="w-5 h-5 text-red-500" aria-hidden="true" />{t("Server and database connections", "ម៉ាស៊ីនមេ និងការតភ្ជាប់មូលដ្ឋានទិន្នន័យ")}</h2>
        <div className="grid gap-3 mt-4 grid-cols-2 lg:grid-cols-4">
          <Stat label={t("Memory in use", "អង្គចងចាំដែលប្រើ")} value={`${data.scope.rssMb} MB`} sub={`${t("heap", "heap")} ${data.scope.heapUsedMb} MB`} />
          <Stat label={t("Event-loop delay (p99)", "ការយឺតរង់ចាំ (p99)")} value={data.eventLoop ? ms(data.eventLoop.p99Ms) : "—"} sub={data.eventLoop ? `${t("median", "មធ្យម")} ${ms(data.eventLoop.p50Ms)} · ${t("worst", "អាក្រក់បំផុត")} ${ms(data.eventLoop.maxMs)}` : t("not measured yet", "មិនទាន់វាស់")} />
          <Stat label={t("Database connections", "ការតភ្ជាប់មូលដ្ឋានទិន្នន័យ")} value={data.pool ? `${data.pool.total - data.pool.idle} / ${data.pool.max}` : "—"} sub={data.pool ? `${t("in use / allowed", "កំពុងប្រើ / អនុញ្ញាត")} · ${t("idle", "ទំនេរ")} ${data.pool.idle}` : t("not available on this database", "មិនមានលើមូលដ្ឋានទិន្នន័យនេះ")} />
          <Stat label={t("Waiting for a connection", "រង់ចាំការតភ្ជាប់")} value={data.pool ? data.pool.waiting : "—"} sub={data.pool && data.pool.waiting > 0 ? t("requests are queuing", "សំណើកំពុងតម្រង់ជួរ") : undefined} />
        </div>
      </section>

      {/* security events */}
      <section aria-labelledby="ss-sec" className={card}>
        <h2 id="ss-sec" className={h2}><ShieldAlert className="w-5 h-5 text-red-500" aria-hidden="true" />{t("Security events (last 24 hours)", "ព្រឹត្តិការណ៍សុវត្ថិភាព (២៤ ម៉ោងចុងក្រោយ)")}</h2>
        {!sec ? (
          <p className="text-sm text-yellow-300 mt-3" role="status">{t("Not available right now (the database did not answer in time).", "មិនអាចប្រើបានឥឡូវនេះ (មូលដ្ឋានទិន្នន័យមិនឆ្លើយទាន់ពេល)។")}</p>
        ) : (
          <>
            {sec.attention.length > 0 && (
              <ul className="mt-3 space-y-2" aria-label={t("Needs attention", "ត្រូវការការយកចិត្តទុកដាក់")}>
                {sec.attention.map((a) => (
                  <li key={a.code} className="rounded-xl border border-red-600/40 bg-red-600/5 text-red-300 text-sm p-3 flex gap-2">
                    <AlertTriangle className="w-4 h-4 flex-none mt-0.5" aria-hidden="true" />
                    <span>{ATTENTION[a.code] ? t(...ATTENTION[a.code]) : a.code} <strong className="text-white">({a.lastHour})</strong></span>
                  </li>
                ))}
              </ul>
            )}
            {sec.counts.length === 0 ? (
              <p className="text-sm text-gray-500 mt-3">{t("No security events in the last 24 hours.", "គ្មានព្រឹត្តិការណ៍សុវត្ថិភាពក្នុង ២៤ ម៉ោងចុងក្រោយ។")}</p>
            ) : (
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-sm min-w-[24rem]">
                  <caption className="sr-only">{t("Security events by kind", "ព្រឹត្តិការណ៍សុវត្ថិភាពតាមប្រភេទ")}</caption>
                  <thead className="text-xs text-gray-500"><tr className="border-b border-white/10"><th className={th}>{t("Event", "ព្រឹត្តិការណ៍")}</th><th className={th}>{t("24 h", "២៤ ម៉ោង")}</th><th className={th}>{t("Last hour", "ម៉ោងចុងក្រោយ")}</th></tr></thead>
                  <tbody>
                    {sec.counts.map((c) => (
                      <tr key={`${c.action}-${c.severity}`} className="border-b border-white/5">
                        <td className="py-2 pr-3"><span className={SEVERITY[c.severity] || ""}>{eventName(c.action, t)}</span></td>
                        <td className="py-2 pr-3 tabular-nums">{c.last24h}</td>
                        <td className="py-2 pr-3 tabular-nums">{c.lastHour}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {sec.recent.length > 0 && (
              <>
                <h3 className="text-sm font-semibold mt-5">{t("Most recent", "ថ្មីៗបំផុត")}</h3>
                <ul className="mt-2 divide-y divide-white/5 text-sm">
                  {sec.recent.map((e, i) => (
                    <li key={`${e.at}-${i}`} className="py-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
                      <span className="text-gray-500 tabular-nums">{new Date(e.at).toLocaleTimeString()}</span>
                      <span className={SEVERITY[e.severity] || ""}>{eventName(e.action, t)}</span>
                      {e.actorId !== null && <span className="text-gray-500">{t("account", "គណនី")} #{e.actorId}</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>

      {/* kiosks */}
      <section aria-labelledby="ss-kiosk" className={card}>
        <h2 id="ss-kiosk" className={h2}><MonitorSmartphone className="w-5 h-5 text-red-500" aria-hidden="true" />{t("Kiosks", "ម៉ាស៊ីនសេវាខ្លួនឯង")}</h2>
        {!k ? (
          <p className="text-sm text-gray-500 mt-3">{t("No kiosk data: the kiosk feature is not set up on this database, or the database did not answer in time.", "គ្មានទិន្នន័យម៉ាស៊ីន៖ មុខងារមិនទាន់ដំឡើងលើមូលដ្ឋានទិន្នន័យនេះ ឬមូលដ្ឋានទិន្នន័យមិនឆ្លើយទាន់ពេល។")}</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mt-3" role="list" aria-label={t("Kiosks by state", "ម៉ាស៊ីនតាមស្ថានភាព")}>
              {[["ONLINE", k.online], ["STALE", k.stale], ["OFFLINE", k.offline], ["UNKNOWN", k.unknown ?? 0], ["LOCKED", k.locked], ["INACTIVE", k.inactive]].map(([s, n]) => (
                <span key={s} role="listitem" className={`${chip} ${kioskState(s).cls}`}>{t(kioskState(s).en, kioskState(s).km)} · {n}</span>
              ))}
            </div>
            {k.devices.length > 0 && (
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-sm min-w-[30rem]">
                  <caption className="sr-only">{t("Kiosk connection", "ការតភ្ជាប់ម៉ាស៊ីន")}</caption>
                  <thead className="text-xs text-gray-500"><tr className="border-b border-white/10"><th className={th}>{t("Name", "ឈ្មោះ")}</th><th className={th}>{t("Branch", "សាខា")}</th><th className={th}>{t("State", "ស្ថានភាព")}</th><th className={th}>{t("Last contact", "ទំនាក់ទំនងចុងក្រោយ")}</th><th className={th}>{t("Agent", "កម្មវិធី")}</th></tr></thead>
                  <tbody>
                    {k.devices.map((d) => {
                      const s = kioskState(d.state);
                      return (
                        <tr key={d.id} className="border-b border-white/5">
                          <td className="py-2 pr-3 font-semibold">{d.label}</td>
                          <td className="py-2 pr-3 text-gray-300">{d.cinema || "—"}</td>
                          <td className="py-2 pr-3"><span className={`${chip} ${s.cls}`} title={t(...s.hint)}>{t(s.en, s.km)}</span></td>
                          <td className="py-2 pr-3 text-gray-400">{age(d.lastContactAgeSeconds, t)}</td>
                          <td className="py-2 pr-3 text-gray-500">{d.agentVersion || "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-3"><Note>{t(CONNECTION_NOTE[0], CONNECTION_NOTE[1])}</Note></div>
          </>
        )}
      </section>

      {/* tills */}
      <section aria-labelledby="ss-tills" className={card}>
        <h2 id="ss-tills" className={h2}><Store className="w-5 h-5 text-red-500" aria-hidden="true" />{t("Tills: last activity", "ម៉ាស៊ីនលក់៖ សកម្មភាពចុងក្រោយ")}</h2>
        {data.tills.length === 0 ? (
          <p className="text-sm text-gray-500 mt-3">{t("No till has made a request since this server started.", "គ្មានម៉ាស៊ីនលក់ណាបានធ្វើសំណើចាប់តាំងពីម៉ាស៊ីនមេចាប់ផ្ដើម។")}</p>
        ) : (
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-sm min-w-[24rem]">
              <caption className="sr-only">{t("Tills and the time of their last request", "ម៉ាស៊ីនលក់ និងពេលនៃសំណើចុងក្រោយ")}</caption>
              <thead className="text-xs text-gray-500"><tr className="border-b border-white/10"><th className={th}>{t("Cashier", "អ្នកគិតលុយ")}</th><th className={th}>{t("Cinema", "រោងភាពយន្ត")}</th><th className={th}>{t("Activity", "សកម្មភាព")}</th><th className={th}>{t("Last request", "សំណើចុងក្រោយ")}</th></tr></thead>
              <tbody>
                {data.tills.map((x) => {
                  const a = tillActivity(x.activity);
                  return (
                    <tr key={x.userId} className="border-b border-white/5">
                      <td className="py-2 pr-3 font-semibold">{x.name}</td>
                      <td className="py-2 pr-3 text-gray-300">{x.cinema || "—"}</td>
                      <td className="py-2 pr-3"><span className={`${chip} ${a.cls}`} title={t(...a.hint)}>{t(a.en, a.km)}</span></td>
                      <td className="py-2 pr-3 text-gray-400">{age(x.lastActivityAgeSeconds, t)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-3"><Note>{t(ACTIVITY_NOTE[0], ACTIVITY_NOTE[1])}</Note></div>
      </section>

      <TelegramPanel t={t} />
    </div>
  );
}
