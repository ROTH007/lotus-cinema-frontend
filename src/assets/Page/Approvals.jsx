// SUPERADMIN only: read-only branch overview, closure requests waiting for a decision, and their history.
// The page gate is cosmetic;
// the real check is requireRoleFromDb on every closure route (a stale token role can still get 403).
import React, { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldAlert, History } from "lucide-react";
import { BranchesAPI } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { ACTION_LABEL, closureError, splitRequests, formatWhen, branchSummary } from "./closureShared";
import StatusBadge from "./StatusBadge";
import ManagerAccess from "./ManagerAccess";

function ClosureApprovals({ t, requests, onDecided, onError }) {
  const [busy, setBusy] = useState(null);
  const { pending } = splitRequests(requests);

  const decide = async (r, approve) => {
    const label = t(ACTION_LABEL[r.action].en, ACTION_LABEL[r.action].km);
    const ok = confirm(
      approve
        ? t(`Approve "${label}" for ${r.branchName}? The branch status changes now.`, `យល់ព្រម "${label}" សម្រាប់ ${r.branchName}? ស្ថានភាពសាខានឹងប្តូរភ្លាមៗ។`)
        : t(`Reject "${label}" for ${r.branchName}?`, `បដិសេធ "${label}" សម្រាប់ ${r.branchName}?`)
    );
    if (!ok) return;
    setBusy(r.id);
    try {
      await (approve ? BranchesAPI.approveClosure(r.id) : BranchesAPI.rejectClosure(r.id));
      await onDecided(approve ? t("Request approved.", "បានយល់ព្រមសំណើ។") : t("Request rejected.", "បានបដិសេធសំណើ។"));
    } catch (e) {
      await onError(e);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="bg-gray-900 border border-amber-500/40 rounded-2xl p-4 sm:p-5" aria-label={t("Waiting for a decision", "រង់ចាំការសម្រេច")}>
      <h3 className="font-bold flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-amber-400" /> {t("Waiting for a decision", "រង់ចាំការសម្រេច")} <span className="text-xs font-normal text-gray-400">({pending.length})</span></h3>
      {pending.length === 0 ? (
        <p className="text-xs text-gray-500 mt-3">{t("Nothing is waiting.", "គ្មានអ្វីរង់ចាំទេ។")}</p>
      ) : (
        <ul className="space-y-2 mt-3">
          {pending.map((r) => (
            <li key={r.id} data-request-id={r.id} className="bg-gray-950/60 border border-gray-800 rounded-xl p-3 flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{r.branchName} · {t(ACTION_LABEL[r.action].en, ACTION_LABEL[r.action].km)}</p>
                <p className="text-xs text-gray-300 mt-1 break-words">{r.reason}</p>
                <p className="text-[11px] text-gray-500 mt-1">{t("Requested by user", "ស្នើដោយអ្នកប្រើ")} #{r.requestedBy}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={busy === r.id} onClick={() => decide(r, true)} className="text-xs font-semibold bg-green-600 text-white hover:bg-green-700 px-3 py-1.5 rounded-lg disabled:opacity-50">
                  {t("Approve", "យល់ព្រម")}
                </button>
                <button type="button" disabled={busy === r.id} onClick={() => decide(r, false)} className="text-xs font-semibold bg-gray-800 text-gray-300 hover:text-white px-3 py-1.5 rounded-lg disabled:opacity-50">
                  {t("Reject", "បដិសេធ")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Decided requests, read-only. Who decided is the user id the server stores (the list carries no names).
function ClosureHistory({ t, requests }) {
  const { history } = splitRequests(requests);
  return (
    <section className="bg-gray-950/60 border border-gray-800 rounded-2xl p-4 sm:p-5" aria-label={t("History", "ប្រវត្តិ")}>
      <h3 className="font-bold flex items-center gap-2 text-gray-300"><History className="w-4 h-4 text-gray-500" /> {t("History", "ប្រវត្តិ")} <span className="text-xs font-normal text-gray-500">({history.length})</span></h3>
      {history.length === 0 ? (
        <p className="text-xs text-gray-500 mt-3">{t("No decisions yet.", "មិនទាន់មានការសម្រេចទេ។")}</p>
      ) : (
        <ul className="space-y-2 mt-3">
          {history.map((r) => (
            <li key={r.id} data-history-id={r.id} className="border border-gray-800 rounded-xl p-3">
              <p className="text-sm font-semibold flex flex-wrap items-center gap-2">
                {r.branchName} · {t(ACTION_LABEL[r.action].en, ACTION_LABEL[r.action].km)}
                <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${r.status === "APPROVED" ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"}`}>
                  {r.status === "APPROVED" ? t("Approved", "បានយល់ព្រម") : t("Rejected", "បានបដិសេធ")}
                </span>
              </p>
              <p className="text-xs text-gray-400 mt-1 break-words">{r.reason}</p>
              <p className="text-[11px] text-gray-500 mt-1">
                {t("Requested by user", "ស្នើដោយអ្នកប្រើ")} #{r.requestedBy} · {t("decided by user", "សម្រេចដោយអ្នកប្រើ")} #{r.decidedBy} · {formatWhen(r.decidedAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Read-only oversight: counts and one row per branch. No edit, delete or switch controls here.
function Overview({ t, branches, requests }) {
  const sum = branchSummary(branches, requests);
  const tiles = [
    { key: "open", en: "Open", km: "បើក", n: sum.open, cls: "text-green-400" },
    { key: "temp", en: "Temporarily closed", km: "បិទបណ្ដោះអាសន្ន", n: sum.temporarilyClosed, cls: "text-amber-400" },
    { key: "off", en: "Switched off", km: "បានបិទ", n: sum.switchedOff, cls: "text-gray-300" },
    { key: "wait", en: "Requests waiting", km: "សំណើរង់ចាំ", n: sum.waiting, cls: "text-amber-300" },
  ];
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label={t("Summary", "សង្ខេប")}>
        {tiles.map((x) => (
          <div key={x.key} data-tile={x.key} className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
            <p className={`text-3xl font-bold ${x.cls}`}>{x.n}</p>
            <p className="text-xs text-gray-400 mt-1">{t(x.en, x.km)}</p>
          </div>
        ))}
      </div>
      <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5" aria-label={t("Branches", "សាខា")}>
        <h3 className="font-bold">{t("Branches", "សាខា")} <span className="text-xs font-normal text-gray-500">({sum.rows.length})</span></h3>
        {sum.rows.length === 0 ? (
          <p className="text-xs text-gray-500 mt-3">{t("No branches.", "គ្មានសាខា។")}</p>
        ) : (
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">{t("Branch", "សាខា")}</th>
                  <th className="py-2 pr-3 font-semibold">{t("Status", "ស្ថានភាព")}</th>
                  <th className="py-2 pr-3 font-semibold">{t("Switched off", "បានបិទ")}</th>
                  <th className="py-2 font-semibold">{t("Request waiting", "សំណើរង់ចាំ")}</th>
                </tr>
              </thead>
              <tbody>
                {sum.rows.map((r) => (
                  <tr key={r.id} data-branch-row={r.id} className="border-t border-gray-800">
                    <td className="py-2 pr-3 font-semibold">{r.name}</td>
                    <td className="py-2 pr-3"><StatusBadge status={r.status} t={t} /></td>
                    <td className="py-2 pr-3 text-gray-400">{r.switchedOff ? t("Yes", "បាទ/ចាស") : t("No", "ទេ")}</td>
                    <td className="py-2 text-xs text-amber-400">
                      {r.waiting ? t(ACTION_LABEL[r.waiting.action].en, ACTION_LABEL[r.waiting.action].km) : <span className="text-gray-600">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default function Approvals() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [requests, setRequests] = useState(null);
  const [branches, setBranches] = useState([]);
  const [msg, setMsg] = useState(null);
  const isSuper = user?.role === "SUPERADMIN";

  // Two reads, each with its own failure: the requests list (already joined with branch names) and the branch list.
  // A failure shows the server's own message and leaves the other half usable.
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

  if (!isSuper)
    return (
      <div className="min-h-screen bg-[#08090D] text-white pt-28 text-center">
        {t("Superadmin access only.", "សម្រាប់តែ Superadmin ប៉ុណ្ណោះ។")}
      </div>
    );

  return (
    <div className="min-h-screen bg-[#08090D] text-white pt-28 pb-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-4">
        {msg && <p role="status" className={`text-xs ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</p>}
        {!requests ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-red-500" />
          </div>
        ) : (
          <>
            <Overview t={t} branches={branches} requests={requests} />
            <ClosureApprovals
              t={t}
              requests={requests}
              onError={async (e) => {
                if (e.status === 409) await load(); // load() clears the notice, so set ours after it
                setMsg({ ok: false, text: closureError(e, t) });
              }}
              onDecided={async (text) => {
                await load();
                setMsg({ ok: true, text });
              }}
            />
            <ClosureHistory t={t} requests={requests} />
            <ManagerAccess t={t} branches={branches} />
          </>
        )}
      </div>
    </div>
  );
}
