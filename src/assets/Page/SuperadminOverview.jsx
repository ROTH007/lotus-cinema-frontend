// Superadmin → Overview: tiles, branch status donut, branch table, recent decisions and manager assignment.
// Everything is computed from the branches, closure requests and staff list the dashboard already reads; nothing is invented.
import React, { useEffect, useState } from "react";
import { Ban, Building2, CheckCircle2, Clock, PauseCircle } from "lucide-react";
import { UsersAPI } from "../../api/client";
import { ACTION_LABEL, cinemaOptions, formatWhen, splitRequests } from "./closureShared";
import StatusBadge from "./StatusBadge";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6";
const link = "text-sm font-semibold text-red-400 hover:text-red-300 min-h-11 inline-flex items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-white rounded";

// A branch is counted once: temporarily closed first, then inactive (status or switched off), else open.
function donutParts(rows) {
  const n = { open: 0, temp: 0, off: 0 };
  for (const r of rows) {
    if (r.status === "TEMPORARILY_CLOSED") n.temp++;
    else if (r.status === "INACTIVE" || r.switchedOff) n.off++;
    else n.open++;
  }
  return [
    { key: "open", en: "Open", km: "បើក", n: n.open, color: "#34d399" },
    { key: "temp", en: "Temporarily closed", km: "បិទបណ្ដោះអាសន្ន", n: n.temp, color: "#fbbf24" },
    { key: "off", en: "Inactive", km: "មិនសកម្ម", n: n.off, color: "#6b7280" },
  ];
}

function Donut({ t, rows }) {
  const parts = donutParts(rows);
  const total = rows.length;
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg viewBox="0 0 140 140" className="w-40 h-40 shrink-0" role="img" aria-label={parts.map((p) => `${t(p.en, p.km)} ${p.n}`).join(", ")}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#1b2133" strokeWidth="18" />
        {total > 0 &&
          parts.map((p) => {
            const len = (p.n / total) * C;
            const el = p.n > 0 && (
              <circle key={p.key} cx="70" cy="70" r={R} fill="none" stroke={p.color} strokeWidth="18"
                strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />
            );
            offset += len;
            return el;
          })}
        <text x="70" y="68" textAnchor="middle" className="fill-white" fontSize="26" fontWeight="700">{total}</text>
        <text x="70" y="86" textAnchor="middle" className="fill-gray-400" fontSize="10">{t("branches", "សាខា")}</text>
      </svg>
      <ul className="space-y-2 text-[15px] w-full">
        {parts.map((p) => (
          <li key={p.key} className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: p.color }} aria-hidden="true" />
            <span className="text-gray-300 flex-1">{t(p.en, p.km)}</span>
            <span className="font-semibold">{p.n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Managers split by what they can see. Its own request, so a failure here leaves the rest of the page usable.
function ManagerSummary({ t, branches, onGo }) {
  const [staff, setStaff] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    UsersAPI.staff().then((r) => setStaff(r.users || [])).catch(() => setFailed(true));
  }, []);

  const managers = (staff || []).filter((u) => u.role === "MANAGER");
  const head = managers.filter((u) => u.cinemaId == null);
  const scoped = managers.filter((u) => u.cinemaId != null);
  const ticket = (staff || []).filter((u) => u.role === "TICKET_STAFF").length;
  const options = cinemaOptions(branches);

  return (
    <section aria-labelledby="mgr-title" className={card}>
      <h2 id="mgr-title" className="text-lg font-bold">{t("Manager assignment", "ការចាត់តាំងអ្នកគ្រប់គ្រង")}</h2>
      {failed ? (
        <p className="text-sm text-gray-400 py-6">{t("Could not load the staff list.", "មិនអាចផ្ទុកបញ្ជីបុគ្គលិកបានទេ។")}</p>
      ) : !staff ? (
        <p className="text-sm text-gray-400 py-6">{t("Loading…", "កំពុងផ្ទុក…")}</p>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3 mt-4 text-center">
            {[
              [t("All cinemas", "គ្រប់រោង"), head.length],
              [t("One cinema", "មួយរោង"), scoped.length],
              [t("Ticket staff", "បុគ្គលិកសំបុត្រ"), ticket],
            ].map(([label, n]) => (
              <div key={label} className="bg-[#0B0E17] border border-white/10 rounded-xl p-3">
                <dd className="text-2xl font-bold">{n}</dd>
                <dt className="text-xs text-gray-400 mt-1">{label}</dt>
              </div>
            ))}
          </dl>
          <ul className="mt-4 space-y-1 text-[15px]">
            {options.map((o) => {
              const n = scoped.filter((u) => u.cinemaId === o.id).length;
              return (
                <li key={o.id} className="flex justify-between gap-3">
                  <span className="text-gray-300 truncate">{o.label}</span>
                  <span className={n ? "font-semibold" : "text-gray-500"}>{n ? t(`${n} manager(s)`, `អ្នកគ្រប់គ្រង ${n}`) : t("none assigned", "មិនទាន់ចាត់តាំង")}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <button type="button" onClick={() => onGo("access")} className={`${link} mt-3`}>{t("Manage access →", "គ្រប់គ្រងសិទ្ធិ →")}</button>
    </section>
  );
}

export default function SuperadminOverview({ t, sum, requests, branches, onGo }) {
  const { pending, history } = splitRequests(requests);
  const tiles = [
    { key: "total", icon: Building2, en: "Total branches", km: "សាខាសរុប", n: sum.rows.length, cls: "text-white", bg: "bg-white/10" },
    { key: "active", icon: CheckCircle2, en: "Active branches", km: "សាខាសកម្ម", n: sum.open, cls: "text-emerald-400", bg: "bg-emerald-500/15" },
    { key: "temp", icon: PauseCircle, en: "Temporarily closed", km: "បិទបណ្ដោះអាសន្ន", n: sum.temporarilyClosed, cls: "text-amber-400", bg: "bg-amber-500/15" },
    { key: "inactive", icon: Ban, en: "Inactive branches", km: "សាខាមិនសកម្ម", n: sum.switchedOff, cls: "text-gray-300", bg: "bg-gray-500/20" },
    { key: "pending", icon: Clock, en: "Pending approvals", km: "ការអនុម័តរង់ចាំ", n: pending.length, cls: "text-red-400", bg: "bg-red-500/15" },
  ];
  const recent = history.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4" aria-label={t("Summary", "សង្ខេប")}>
        {tiles.map((x) => (
          <div key={x.key} data-tile={x.key} className={`${card} flex items-center gap-4`}>
            <span className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${x.bg} ${x.cls}`}><x.icon className="w-6 h-6" aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className={`text-[32px] font-bold leading-none ${x.cls}`}>{x.n}</p>
              <p className="text-sm text-gray-400 mt-2">{t(x.en, x.km)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section aria-labelledby="donut-title" className={card}>
          <h2 id="donut-title" className="text-lg font-bold mb-4">{t("Branch status", "ស្ថានភាពសាខា")}</h2>
          {sum.rows.length === 0 ? <p className="text-sm text-gray-400 py-6">{t("No branches.", "គ្មានសាខា។")}</p> : <Donut t={t} rows={sum.rows} />}
        </section>

        <section aria-labelledby="ov-branches-title" className={`${card} xl:col-span-2`}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="ov-branches-title" className="text-lg font-bold">{t("Branch overview", "ទិដ្ឋភាពសាខា")}</h2>
            <button type="button" onClick={() => onGo("branches")} className={link}>{t("All branches →", "សាខាទាំងអស់ →")}</button>
          </div>
          {sum.rows.length === 0 ? (
            <p className="text-sm text-gray-400 py-6">{t("No branches.", "គ្មានសាខា។")}</p>
          ) : (
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-[15px] text-left min-w-[420px]">
                <caption className="sr-only">{t("Branches and their status", "សាខា និងស្ថានភាព")}</caption>
                <thead className="text-xs uppercase tracking-wide text-gray-400">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-semibold">{t("Branch", "សាខា")}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{t("Status", "ស្ថានភាព")}</th>
                    <th scope="col" className="py-2 font-semibold">{t("Request waiting", "សំណើរង់ចាំ")}</th>
                  </tr>
                </thead>
                <tbody>
                  {sum.rows.map((r) => (
                    <tr key={r.id} className="border-t border-white/10">
                      <td className="py-2.5 pr-3 font-semibold">{r.name}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={r.status} t={t} /></td>
                      <td className="py-2.5 text-amber-300">{r.waiting ? t(ACTION_LABEL[r.waiting.action].en, ACTION_LABEL[r.waiting.action].km) : <span className="text-gray-600">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section aria-labelledby="recent-title" className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-title" className="text-lg font-bold">{t("Recent approval activity", "សកម្មភាពអនុម័តថ្មីៗ")}</h2>
            <button type="button" onClick={() => onGo("history")} className={link}>{t("Full history →", "ប្រវត្តិទាំងអស់ →")}</button>
          </div>
          {recent.length === 0 ? (
            <p className="text-sm text-gray-400 py-6">{t("No decisions yet.", "មិនទាន់មានការសម្រេចទេ។")}</p>
          ) : (
            <ul className="divide-y divide-white/10 mt-2">
              {recent.map((r) => (
                <li key={r.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{r.branchName} · {t(ACTION_LABEL[r.action].en, ACTION_LABEL[r.action].km)}</p>
                    <p className="text-xs text-gray-400 mt-1">{formatWhen(r.decidedAt)}</p>
                  </div>
                  <span className={`text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0 ${r.status === "APPROVED" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                    {r.status === "APPROVED" ? t("Approved", "បានយល់ព្រម") : t("Rejected", "បានបដិសេធ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <p className="text-sm text-gray-300">
              {pending.length === 0
                ? t("No request is waiting for a decision.", "គ្មានសំណើរង់ចាំការសម្រេចទេ។")
                : t(`${pending.length} request(s) are waiting for your decision.`, `មានសំណើ ${pending.length} រង់ចាំការសម្រេចរបស់អ្នក។`)}
            </p>
            <button type="button" onClick={() => onGo("approvals")} className="min-h-11 px-4 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
              {t("Review approvals", "ពិនិត្យការអនុម័ត")}
            </button>
          </div>
        </section>

        <ManagerSummary t={t} branches={branches} onGo={onGo} />
      </div>
    </div>
  );
}
