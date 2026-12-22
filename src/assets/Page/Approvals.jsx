// Superadmin dashboard (/approvals): overview, branches, closure approvals, their history, and manager access.
// The page gate is cosmetic; the real check is requireRoleFromDb on every route (a stale token role still gets 403).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { BranchesAPI } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { ACTION_LABEL, closureError, splitRequests, formatWhen, branchSummary } from "./closureShared";
import { filterHistory, pageOf } from "./superadminHistory";
import { SECTIONS } from "./superadminSections";
import SuperadminShell, { ConfirmDialog } from "./SuperadminShell";
import StatusBadge from "./StatusBadge";
import ManagerAccess from "./ManagerAccess";

const PAGE_SIZE = 10;
const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6";
const emptyCls = "text-sm text-gray-400 py-10 text-center";
const btn = "min-h-11 px-4 rounded-xl text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40";

function Overview({ t, sum, pendingCount, onGo }) {
  const tiles = [
    { key: "total", en: "Total branches", km: "សាខាសរុប", n: sum.rows.length, cls: "text-white" },
    { key: "active", en: "Active branches", km: "សាខាសកម្ម", n: sum.open, cls: "text-emerald-400" },
    { key: "temp", en: "Temporarily closed", km: "បិទបណ្ដោះអាសន្ន", n: sum.temporarilyClosed, cls: "text-amber-400" },
    { key: "inactive", en: "Inactive branches", km: "សាខាមិនសកម្ម", n: sum.switchedOff, cls: "text-gray-300" },
    { key: "pending", en: "Pending approvals", km: "ការអនុម័តរង់ចាំ", n: pendingCount, cls: "text-red-400" },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4" aria-label={t("Summary", "សង្ខេប")}>
        {tiles.map((x) => (
          <div key={x.key} data-tile={x.key} className={card}>
            <p className={`text-[32px] font-bold leading-none ${x.cls}`}>{x.n}</p>
            <p className="text-sm text-gray-400 mt-2">{t(x.en, x.km)}</p>
          </div>
        ))}
      </div>
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <p className="text-[15px] text-gray-300">
          {pendingCount === 0
            ? t("No request is waiting for a decision.", "គ្មានសំណើរង់ចាំការសម្រេចទេ។")
            : t(`${pendingCount} request(s) are waiting for your decision.`, `មានសំណើ ${pendingCount} រង់ចាំការសម្រេចរបស់អ្នក។`)}
        </p>
        <button type="button" onClick={() => onGo("approvals")} className={`${btn} bg-red-600 hover:bg-red-700 text-white`}>
          {t("Review approvals", "ពិនិត្យការអនុម័ត")}
        </button>
      </div>
    </div>
  );
}

function Branches({ t, rows }) {
  return (
    <section aria-labelledby="branches-title" className={card}>
      <h2 id="branches-title" className="text-xl font-bold">{t("Branch overview", "ទិដ្ឋភាពសាខា")}</h2>
      <p className="text-sm text-gray-400 mt-1">{t("Read-only. Closures are requested by managers and decided here.", "អានតែប៉ុណ្ណោះ។ អ្នកគ្រប់គ្រងស្នើ ហើយអ្នកសម្រេចនៅទីនេះ។")}</p>
      {rows.length === 0 ? (
        <p className={emptyCls}>{t("No branches.", "គ្មានសាខា។")}</p>
      ) : (
        <div className="overflow-x-auto mt-5">
          <table className="w-full text-[15px] text-left min-w-[560px]">
            <caption className="sr-only">{t("Branches and their status", "សាខា និងស្ថានភាព")}</caption>
            <thead className="text-xs uppercase tracking-wide text-gray-400">
              <tr>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Branch", "សាខា")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Status", "ស្ថានភាព")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Switched off", "បានបិទ")}</th>
                <th scope="col" className="py-3 font-semibold">{t("Request waiting", "សំណើរង់ចាំ")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} data-branch-row={r.id} className="border-t border-white/10">
                  <td className="py-3 pr-3 font-semibold">{r.name}</td>
                  <td className="py-3 pr-3"><StatusBadge status={r.status} t={t} /></td>
                  <td className="py-3 pr-3 text-gray-300">{r.switchedOff ? t("Yes", "បាទ/ចាស") : t("No", "ទេ")}</td>
                  <td className="py-3 text-amber-300">
                    {r.waiting ? t(ACTION_LABEL[r.waiting.action].en, ACTION_LABEL[r.waiting.action].km) : <span className="text-gray-600">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Pending({ t, requests, busy, onAsk }) {
  const { pending } = splitRequests(requests);
  return (
    <section aria-labelledby="pending-title" className={card}>
      <h2 id="pending-title" className="text-xl font-bold">{t("Pending approvals", "ការអនុម័តរង់ចាំ")} <span className="text-base font-normal text-gray-400">({pending.length})</span></h2>
      {pending.length === 0 ? (
        <p className={emptyCls}>{t("Nothing is waiting.", "គ្មានអ្វីរង់ចាំទេ។")}</p>
      ) : (
        <ul className="space-y-3 mt-5">
          {pending.map((r) => (
            <li key={r.id} data-request-id={r.id} className="bg-[#0B0E17] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{r.branchName} · {t(ACTION_LABEL[r.action].en, ACTION_LABEL[r.action].km)}</p>
                <p className="text-[15px] text-gray-300 mt-1 break-words">{r.reason}</p>
                <p className="text-xs text-gray-400 mt-1">{t("Requested by user", "ស្នើដោយអ្នកប្រើ")} #{r.requestedBy}</p>
              </div>
              <div className="flex gap-2 sm:flex-none">
                <button type="button" disabled={busy} onClick={() => onAsk(r, true)} className={`${btn} bg-emerald-600 hover:bg-emerald-700 text-white`}>{t("Approve", "យល់ព្រម")}</button>
                <button type="button" disabled={busy} onClick={() => onAsk(r, false)} className={`${btn} bg-white/10 hover:bg-white/15 text-white`}>{t("Reject", "បដិសេធ")}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function History({ t, requests }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const { history } = splitRequests(requests);
  const filtered = useMemo(() => filterHistory(history, { query, status }), [history, query, status]);
  const view = pageOf(filtered, page, PAGE_SIZE);
  const fieldCls = "min-h-11 rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";

  return (
    <section aria-labelledby="history-title" className={card}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="history-title" className="text-xl font-bold">{t("Approval history", "ប្រវត្តិអនុម័ត")} <span className="text-base font-normal text-gray-400">({filtered.length})</span></h2>
        <div className="flex flex-wrap gap-3">
          <label className="text-sm">
            <span className="sr-only">{t("Search history", "ស្វែងរកប្រវត្តិ")}</span>
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder={t("Search branch or reason", "ស្វែងរកសាខា ឬហេតុផល")} className={`${fieldCls} w-full sm:w-64`} />
          </label>
          <label className="text-sm">
            <span className="sr-only">{t("Filter by status", "ច្រោះតាមស្ថានភាព")}</span>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={fieldCls}>
              <option value="ALL">{t("All decisions", "ការសម្រេចទាំងអស់")}</option>
              <option value="APPROVED">{t("Approved", "បានយល់ព្រម")}</option>
              <option value="REJECTED">{t("Rejected", "បានបដិសេធ")}</option>
            </select>
          </label>
        </div>
      </div>

      {view.rows.length === 0 ? (
        <p className={emptyCls}>{history.length === 0 ? t("No decisions yet.", "មិនទាន់មានការសម្រេចទេ។") : t("No decisions match.", "គ្មានការសម្រេចត្រូវនឹងការស្វែងរកទេ។")}</p>
      ) : (
        <ul className="divide-y divide-white/10 mt-5">
          {view.rows.map((r) => (
            <li key={r.id} data-history-id={r.id} className="py-3">
              <p className="font-semibold flex flex-wrap items-center gap-2">
                {r.branchName} · {t(ACTION_LABEL[r.action].en, ACTION_LABEL[r.action].km)}
                <span className={`text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${r.status === "APPROVED" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                  {r.status === "APPROVED" ? t("Approved", "បានយល់ព្រម") : t("Rejected", "បានបដិសេធ")}
                </span>
              </p>
              <p className="text-[15px] text-gray-300 mt-1 break-words">{r.reason}</p>
              <p className="text-xs text-gray-400 mt-1">
                {t("Requested by user", "ស្នើដោយអ្នកប្រើ")} #{r.requestedBy} · {t("decided by user", "សម្រេចដោយអ្នកប្រើ")} #{r.decidedBy} · {formatWhen(r.decidedAt)}
              </p>
            </li>
          ))}
        </ul>
      )}

      {view.pages > 1 && (
        <nav aria-label={t("History pages", "ទំព័រប្រវត្តិ")} className="flex items-center justify-end gap-3 mt-5">
          <button type="button" disabled={view.page <= 1} onClick={() => setPage(view.page - 1)} className={`${btn} border border-white/15 hover:bg-white/5`}>{t("Previous", "មុន")}</button>
          <span className="text-sm text-gray-300">{view.page} / {view.pages}</span>
          <button type="button" disabled={view.page >= view.pages} onClick={() => setPage(view.page + 1)} className={`${btn} border border-white/15 hover:bg-white/5`}>{t("Next", "បន្ទាប់")}</button>
        </nav>
      )}
    </section>
  );
}

export default function Approvals() {
  const { user, logout } = useAuth();
  const { t, isKhmer, toggleLanguage } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = SECTIONS.some((s) => s.key === searchParams.get("section")) ? searchParams.get("section") : "overview";
  const go = (key) => setSearchParams({ section: key });

  const [requests, setRequests] = useState(null);
  const [branches, setBranches] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(null); // { request, approve }
  const isSuper = user?.role === "SUPERADMIN";

  // Two reads, each with its own failure: a failure shows the server's message and leaves the other half usable.
  const load = useCallback(async () => {
    const [reqs, brs] = await Promise.allSettled([BranchesAPI.closureRequests(), BranchesAPI.all()]);
    setRequests(reqs.status === "fulfilled" ? reqs.value.requests || [] : []);
    setBranches(brs.status === "fulfilled" ? brs.value.branches || [] : []);
    const failed = [reqs, brs].find((x) => x.status === "rejected");
    setMsg(failed ? { ok: false, text: closureError(failed.reason, t) } : null);
  }, [t]);
  useEffect(() => {
    if (isSuper) load();
  }, [isSuper, load]);

  const decide = async () => {
    const { request: r, approve } = ask;
    setBusy(true);
    try {
      await (approve ? BranchesAPI.approveClosure(r.id) : BranchesAPI.rejectClosure(r.id));
      setAsk(null);
      await load();
      setMsg({ ok: true, text: approve ? t("Request approved.", "បានយល់ព្រមសំណើ។") : t("Request rejected.", "បានបដិសេធសំណើ។") });
    } catch (e) {
      setAsk(null);
      if (e.status === 409) await load();
      setMsg({ ok: false, text: closureError(e, t) });
    } finally {
      setBusy(false);
    }
  };

  if (!isSuper)
    return (
      <div className="min-h-screen bg-[#07080C] text-white pt-28 text-center">
        {t("Superadmin access only.", "សម្រាប់តែ Superadmin ប៉ុណ្ណោះ។")}
      </div>
    );

  const active = SECTIONS.find((s) => s.key === section);
  const sum = branchSummary(branches, requests || []);
  const pendingCount = splitRequests(requests || []).pending.length;

  return (
    <SuperadminShell
      active={section}
      onPick={go}
      title={t(active.en, active.km)}
      t={t}
      isKhmer={isKhmer}
      toggleLanguage={toggleLanguage}
      user={user}
      onLogout={logout}
    >
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.text}</p>}

      {section === "access" ? (
        <ManagerAccess t={t} branches={branches} currentUserId={user?.id} />
      ) : !requests ? (
        <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
      ) : section === "overview" ? (
        <Overview t={t} sum={sum} pendingCount={pendingCount} onGo={go} />
      ) : section === "branches" ? (
        <Branches t={t} rows={sum.rows} />
      ) : section === "approvals" ? (
        <Pending t={t} requests={requests} busy={busy} onAsk={(request, approve) => setAsk({ request, approve })} />
      ) : (
        <History t={t} requests={requests} />
      )}

      <ConfirmDialog
        open={!!ask}
        title={ask?.approve ? t("Approve this request?", "យល់ព្រមសំណើនេះ?") : t("Reject this request?", "បដិសេធសំណើនេះ?")}
        body={
          ask
            ? ask.approve
              ? t(`${ask.request.branchName}: the branch status changes now.`, `${ask.request.branchName}៖ ស្ថានភាពសាខានឹងប្ដូរភ្លាមៗ។`)
              : t(`${ask.request.branchName}: the branch stays as it is.`, `${ask.request.branchName}៖ សាខានឹងនៅដដែល។`)
            : ""
        }
        confirmLabel={ask?.approve ? t("Approve", "យល់ព្រម") : t("Reject", "បដិសេធ")}
        cancelLabel={t("Cancel", "បោះបង់")}
        danger={!ask?.approve}
        busy={busy}
        onConfirm={decide}
        onCancel={() => setAsk(null)}
      />
    </SuperadminShell>
  );
}
