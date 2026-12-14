// Manager → Dashboard. Figures: GET /api/manager/dashboard. Recent bookings: GET /api/manager/bookings.
import React, { useCallback, useEffect, useRef, useState } from "react";
// Capitalised alias: the project's lint rule does not see <motion.div> as a use of `motion`.
import { animate, motion as Motion, useReducedMotion } from "framer-motion";
import { BarChart3, DollarSign, Film, Receipt, Ticket, TrendingUp, Users } from "lucide-react";
import { ManagerAPI } from "../../api/client";

const money = (v) => `$${Number(v || 0).toFixed(2)}`;
const whole = (v) => String(Math.round(v));
const GLASS = "rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.015]";
const LIFT = "transition motion-safe:hover:-translate-y-0.5 hover:border-[#00D9FF]/40";

// data, or the server's error message, and a way to try again
function useLoad(fetcher) {
  const [state, setState] = useState({ data: null, error: "" });
  const load = useCallback(() => {
    setState({ data: null, error: "" });
    fetcher()
      .then((data) => setState({ data, error: "" }))
      .catch((e) => setState({ data: null, error: e.message }));
  }, [fetcher]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}

function CountUp({ value, format }) {
  const ref = useRef(null);
  const still = useReducedMotion();
  useEffect(() => {
    const show = (v) => ref.current && (ref.current.textContent = format(v));
    if (still) return void show(value);
    const run = animate(0, value, { duration: 0.9, ease: "easeOut", onUpdate: show });
    return () => run.stop();
  }, [value, still, format]);
  return <span ref={ref} />;
}

function Panel({ title, icon, children, delay = 0 }) {
  const Icon = icon;
  return (
    <Motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className={`${GLASS} p-4 sm:p-5 min-w-0 flex flex-col`}>
      <h3 className="flex items-center gap-2 text-sm mb-4">
        <Icon className="w-4 h-4 text-[#00D9FF]" />
        {title}
      </h3>
      {children}
    </Motion.section>
  );
}

const Bones = ({ className }) => <div aria-hidden="true" className={`rounded-2xl bg-white/5 animate-pulse motion-reduce:animate-none ${className}`} />;

const Nothing = ({ t }) => <p className="text-gray-500 text-sm py-6 text-center">{t("No data yet.", "មិនទាន់មានទិន្នន័យ។")}</p>;

function Failed({ t, error, retry }) {
  return (
    <div role="alert" className="rounded-2xl border border-[#E50935]/40 bg-[#E50935]/10 p-4 text-sm flex flex-wrap items-center gap-3">
      <span className="text-red-300">{error}</span>
      <button type="button" onClick={retry} className="ml-auto rounded-lg border border-white/15 px-3 py-1.5 text-xs hover:bg-white/5">
        {t("Try again", "ព្យាយាមម្តងទៀត")}
      </button>
    </div>
  );
}

function Figures({ t, d }) {
  const revenue = Number(d.totals.totalRevenue);
  const bookings = Number(d.totals.totalBookings);
  const cards = [
    { icon: DollarSign, label: t("Total revenue", "ចំណូលសរុប"), value: revenue, format: money, sub: `${t("avg", "មធ្យម")} ${money(bookings ? revenue / bookings : 0)} / ${t("booking", "ការកក់")}` },
    { icon: Ticket, label: t("Bookings", "ការកក់"), value: bookings, format: whole },
    { icon: Film, label: t("Now showing", "កំពុងបញ្ចាំង"), value: Number(d.totals.moviesShowing), format: whole },
    { icon: Users, label: t("Customers", "អតិថិជន"), value: Number(d.totals.totalCustomers), format: whole },
  ];
  const movies = d.byMovie.slice(0, 8);
  const days = d.byDay.slice(-14);
  const maxMovie = Math.max(1, ...movies.map((m) => Number(m.revenue)));
  const maxDay = Math.max(1, ...days.map((x) => Number(x.revenue) || 0));
  // cyan only; the highest bar is the bright one
  const tone = (value, max, to) => (Number(value) === max ? `bg-gradient-to-${to} from-[#00D9FF] to-[#9DF0FF]` : `bg-gradient-to-${to} from-[#00D9FF]/25 to-[#00D9FF]/70`);
  const short = (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0));

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-4 sm:gap-6">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <Motion.div key={c.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <div className={`${GLASS} ${LIFT} h-full p-4 sm:p-5`}>
                <span className="inline-flex w-9 h-9 items-center justify-center rounded-xl bg-[#00D9FF]/10 text-[#00D9FF] mb-3">
                  <Icon className="w-4 h-4" />
                </span>
                <p className="text-xl sm:text-2xl leading-none break-words">
                  <CountUp value={c.value} format={c.format} />
                </p>
                <p className="text-xs text-gray-400 mt-2">{c.label}</p>
                {c.sub && <p className="text-[10px] text-gray-500 mt-0.5">{c.sub}</p>}
              </div>
            </Motion.div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <Panel title={t("Revenue by movie", "ចំណូលតាមភាពយន្ត")} icon={TrendingUp} delay={0.2}>
          {movies.length === 0 ? (
            <Nothing t={t} />
          ) : (
            <div className={`flex-1 flex flex-col gap-3 ${movies.length >= 5 ? "justify-between" : "justify-start"}`}>
              {movies.map((m, i) => (
                <div key={m.title}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="truncate pr-3 text-gray-300">{m.title}</span>
                    <span className="text-[#00D9FF] flex-none">{money(m.revenue)}</span>
                  </div>
                  <div className="bg-white/5 rounded-full h-2 overflow-hidden">
                    <Motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: Number(m.revenue) / maxMovie }}
                      transition={{ duration: 0.7, delay: 0.25 + i * 0.04, ease: "easeOut" }}
                      className={`h-full origin-left rounded-full ${tone(m.revenue, maxMovie, "r")}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title={t("Revenue by day", "ចំណូលតាមថ្ងៃ")} icon={BarChart3} delay={0.25}>
          {days.length === 0 ? (
            <Nothing t={t} />
          ) : (
            <div className="flex-1 min-h-52 max-h-[21rem] flex items-stretch justify-center gap-1 sm:gap-2">
              {days.map((x, i) => (
                <div key={x.day} className="flex-1 min-w-4 sm:min-w-6 max-w-14 flex flex-col items-center gap-1.5" title={`${x.day}: ${money(x.revenue)}`}>
                  <div className="flex-1 w-full flex items-end pt-4">
                    <div className="relative w-full" style={{ height: `${Math.max(4, (Number(x.revenue) / maxDay) * 100)}%` }}>
                      <span className="absolute bottom-full inset-x-0 mb-1 flex justify-center whitespace-nowrap text-[8px] sm:text-[10px] text-gray-400">
                        <span className="hidden sm:inline">$</span>
                        {short(Number(x.revenue) || 0)}
                      </span>
                      <Motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.6, delay: 0.25 + i * 0.03, ease: "easeOut" }}
                        className={`h-full origin-bottom rounded-t ${tone(x.revenue, maxDay, "t")}`}
                      />
                    </div>
                  </div>
                  <span className="text-[9px] text-gray-500 whitespace-nowrap">
                    <span className="sm:hidden">{String(x.day).slice(8)}</span>
                    <span className="hidden sm:inline">{String(x.day).slice(5)}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

export default function ManagerDashboard({ t }) {
  const stats = useLoad(ManagerAPI.dashboard);
  const recent = useLoad(ManagerAPI.bookings); // newest first from the server

  return (
    <div className="space-y-4 sm:space-y-6">
      {stats.error ? (
        <Failed t={t} error={stats.error} retry={stats.reload} />
      ) : !stats.data ? (
        <div role="status" aria-label={t("Loading", "កំពុងផ្ទុក")} className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <Bones key={i} className="h-32" />
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
            <Bones className="h-64" />
            <Bones className="h-64" />
          </div>
        </div>
      ) : (
        <Figures t={t} d={stats.data} />
      )}

      <Panel title={t("Recent bookings", "ការកក់ថ្មីៗ")} icon={Receipt} delay={0.3}>
        {recent.error ? (
          <Failed t={t} error={recent.error} retry={recent.reload} />
        ) : !recent.data ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Bones key={i} className="h-12" />
            ))}
          </div>
        ) : recent.data.length === 0 ? (
          <Nothing t={t} />
        ) : (
          <ul className="divide-y divide-white/5">
            {recent.data.slice(0, 6).map((b) => (
              <li key={b.booking_id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate">{b.title}</p>
                  <p className="text-[11px] text-gray-500 truncate">
                    {b.booking_ref} · {b.username} · {t("Show", "បញ្ចាំង")} {b.show_date} {b.start_time}
                  </p>
                </div>
                <div className="text-right flex-none">
                  <p className="text-sm">{money(b.total_price)}</p>
                  <p className={`text-[10px] ${b.status === "CONFIRMED" ? "text-green-400" : b.status === "CANCELLED" ? "text-[#E50935]" : "text-gray-400"}`}>{b.status}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
