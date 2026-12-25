// HR portal (HR-1): the employee list with search and filters, the employee page, and "Add employee".
// HR and Superadmin: private tier and every action. A manager (read-only roster): their cinema's staff, no private fields, no actions.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Plus, ScanLine, Search } from "lucide-react";
import { HrAPI } from "../../api/client";
import EmployeeDetail from "./EmployeeDetail";
import { EmployeeDialog } from "./HrDialogs";
import RosterPanel from "./RosterPanel";
import AttendancePanel from "./AttendancePanel";
import HrOverview from "./HrOverview";
import { SCANNER_PATH } from "./scanShared";
import { DEPARTMENTS, PAGE_SIZE, STATUS, branchName, displayName, hrError, label, note, pages, statusLabel, warningShort } from "./hrShared";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6 min-w-0";
const input = "rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-red-500";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-sm font-semibold disabled:opacity-50";
const chip = "inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold";

export default function HrPortal({ t, isKhmer, role, onGoAccess }) {
  const [meta, setMeta] = useState(null);
  const [metaError, setMetaError] = useState(null);
  const [filters, setFilters] = useState({ q: "", cinemaId: "", status: "", department: "", account: "", attention: "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [view, setView] = useState("overview"); // overview (HR-5a) | employees | roster (HR-2) | attendance (HR-3)
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState(null);
  const seq = useRef(0); // only the newest answer is shown

  useEffect(() => { HrAPI.meta().then(setMeta).catch(setMetaError); }, []);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const r = await HrAPI.list(filters);
      if (mine === seq.current) { setData(r); setError(null); }
    } catch (e) { if (mine === seq.current) setError(e); } finally { if (mine === seq.current) setLoading(false); }
  }, [filters]);
  useEffect(() => {
    if (!meta) return undefined;
    const timer = setTimeout(load, filters.q ? 250 : 0); // wait while typing
    return () => clearTimeout(timer);
  }, [meta, load, filters.q]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.type === "checkbox" ? (e.target.checked ? "1" : "") : e.target.value, page: 1 }));

  if (metaError) return <div className={`${card} text-center`} role="alert"><p className="text-red-400">{hrError(metaError, t)}</p></div>;
  if (!meta) return <div className="flex justify-center py-16" role="status"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>;

  if (openId) return <EmployeeDetail id={openId} meta={meta} t={t} isKhmer={isKhmer} role={role} onBack={() => setOpenId(null)} onChanged={load} onGoAccess={onGoAccess} />;

  const priv = meta.canSeePrivate;
  const rows = data ? data.employees : [];
  const tab = (key, text) => (
    <button type="button" role="tab" aria-selected={view === key} onClick={() => setView(key)} data-testid={`hr-tab-${key}`}
      className={`rounded-xl border px-4 py-2 text-sm font-semibold ${view === key ? "border-red-500/60 bg-red-600/25" : "border-white/15 bg-white/5 hover:bg-white/10"}`}>{text}</button>
  );
  const tabs = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("HR views", "ទិដ្ឋភាព HR")}>{tab("overview", t("Overview", "ទិដ្ឋភាពទូទៅ"))}{tab("employees", t("Employees", "និយោជិត"))}{tab("roster", t("Roster", "កាលវិភាគការងារ"))}{tab("attendance", t("Attendance", "វត្តមាន"))}</div>
      <Link to={SCANNER_PATH} className="rounded-xl border border-red-500/50 bg-red-600/20 hover:bg-red-600/30 px-4 py-2 text-sm font-semibold inline-flex items-center gap-2" data-testid="hr-scanner-link"><ScanLine className="w-4 h-4" aria-hidden="true" />{t("Open the staff scanner", "បើកម៉ាស៊ីនស្កេនបុគ្គលិក")}</Link>
    </div>
  );
  // where the Overview's "Open" buttons lead: the employee list already filtered by "Needs attention", the attendance board, the roster
  const goFromOverview = (to) => { if (to === "attention") setFilters((f) => ({ ...f, attention: "1", page: 1 })); setView(to === "attention" ? "employees" : to); };
  if (view === "overview") return <div className="space-y-5" data-testid="hr-portal">{tabs}<HrOverview t={t} isKhmer={isKhmer} role={role} onGo={goFromOverview} /></div>;
  if (view === "roster") return <div className="space-y-5" data-testid="hr-portal">{tabs}<RosterPanel t={t} isKhmer={isKhmer} meta={meta} /></div>;
  if (view === "attendance") return <div className="space-y-5" data-testid="hr-portal">{tabs}<AttendancePanel t={t} isKhmer={isKhmer} meta={meta} /></div>;
  return (
    <div className="space-y-5" lang={isKhmer ? "km" : "en"} data-testid="hr-portal">
      {tabs}
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="w-4 h-4 absolute left-3 top-3 text-gray-500" aria-hidden="true" />
          <input type="search" className={`${input} w-full pl-9`} placeholder={t("Search by name or number (LC-0001)", "ស្វែងរកតាមឈ្មោះ ឬលេខ (LC-0001)")} value={filters.q} onChange={set("q")} aria-label={t("Search employees", "ស្វែងរកនិយោជិត")} data-testid="hr-search" />
        </div>
        {meta.branches.length > 1 || priv ? (
          <select className={input} value={filters.cinemaId} onChange={set("cinemaId")} aria-label={t("Branch", "សាខា")} data-testid="hr-filter-branch">
            <option value="">{t("All branches", "គ្រប់សាខា")}</option>
            {meta.branches.map((b) => <option key={b.cinemaId} value={b.cinemaId}>{branchName(b, t, isKhmer)}</option>)}
            {priv && <option value="head">{t("Head office", "ការិយាល័យកណ្ដាល")}</option>}
          </select>
        ) : null}
        <select className={input} value={filters.status} onChange={set("status")} aria-label={t("Status", "ស្ថានភាព")} data-testid="hr-filter-status">
          <option value="">{t("Any status", "គ្រប់ស្ថានភាព")}</option>
          {meta.statuses.filter((s) => priv || s !== "ENDED").map((s) => <option key={s} value={s}>{statusLabel(s, t)}</option>)}
        </select>
        <select className={input} value={filters.department} onChange={set("department")} aria-label={t("Department", "ផ្នែក")}>
          <option value="">{t("Any department", "គ្រប់ផ្នែក")}</option>
          {meta.departments.map((d) => <option key={d} value={d}>{label(DEPARTMENTS, d, t)}</option>)}
        </select>
        {priv && (
          <>
            <select className={input} value={filters.account} onChange={set("account")} aria-label={t("Account", "គណនី")}>
              <option value="">{t("Any account", "គ្រប់គណនី")}</option>
              <option value="linked">{t("Has account", "មានគណនី")}</option>
              <option value="none">{t("No account", "គ្មានគណនី")}</option>
            </select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={filters.attention === "1"} onChange={set("attention")} data-testid="hr-filter-attention" />{t("Needs attention", "ត្រូវការការយកចិត្តទុកដាក់")}</label>
          </>
        )}
        {meta.canEdit && <button type="button" className={`${btn} flex items-center gap-2 border-red-500/50 bg-red-600/25`} onClick={() => setAdding(true)} data-testid="hr-add"><Plus className="w-4 h-4" aria-hidden="true" />{t("Add employee", "បន្ថែមនិយោជិត")}</button>}
      </div>

      {msg && <p role="status" className="text-sm text-emerald-300" data-testid="hr-message">{msg}</p>}
      {error && <p role="alert" className="text-sm text-red-400">{hrError(error, t)}</p>}
      {!priv && <p className="text-xs text-gray-500">{note("roster", t)}</p>}

      <section className={card} aria-label={t("Employees", "និយោជិត")}>
        {!data && loading ? <div className="flex justify-center py-10" role="status"><Loader2 className="w-6 h-6 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[40rem]" data-testid="hr-table">
                <caption className="sr-only">{t("Employees", "និយោជិត")}</caption>
                <thead className="text-xs text-gray-500"><tr className="border-b border-white/10 text-left">
                  <th className="py-2 pr-3 font-medium">{t("No.", "លេខ")}</th><th className="py-2 pr-3 font-medium">{t("Name", "ឈ្មោះ")}</th><th className="py-2 pr-3 font-medium">{t("Position", "មុខតំណែង")}</th>
                  <th className="py-2 pr-3 font-medium">{t("Branch", "សាខា")}</th><th className="py-2 pr-3 font-medium">{t("Status", "ស្ថានភាព")}</th><th className="py-2 font-medium">{t("Account", "គណនី")}</th>
                </tr></thead>
                <tbody>
                  {rows.map((e) => (
                    <tr key={e.id} className="border-b border-white/5 hover:bg-white/[0.03]" data-testid="hr-row">
                      <td className="py-2 pr-3 text-gray-400 whitespace-nowrap">{e.number}</td>
                      <td className="py-2 pr-3"><button type="button" className="font-semibold text-left hover:text-red-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 rounded" onClick={() => setOpenId(e.id)}>{displayName(e, isKhmer)}</button></td>
                      <td className="py-2 pr-3 text-gray-300">{e.position}<span className="block text-xs text-gray-500">{label(DEPARTMENTS, e.department, t)}</span></td>
                      <td className="py-2 pr-3">{e.status === "ENDED" ? "—" : branchName(e.branch, t, isKhmer)}</td>
                      <td className="py-2 pr-3"><span className={`${chip} ${STATUS[e.status].cls}`}>{statusLabel(e.status, t)}</span></td>
                      <td className="py-2">
                        {e.hasAccount ? <span className={`${chip} bg-black/20 text-gray-300 border-white/15`}>{t("Linked", "បានភ្ជាប់")}</span> : <span className="text-gray-600">—</span>}
                        {(e.warnings || []).map((w) => <span key={w.code} className={`${chip} ml-1 bg-yellow-500/10 text-yellow-300 border-yellow-500/30`} data-testid="hr-badge">{warningShort(w, t)}</span>)}
                      </td>
                    </tr>
                  ))}
                  {data && !rows.length && <tr><td colSpan={6} className="py-8 text-center text-gray-500">{t("No employees match.", "គ្មាននិយោជិតត្រូវគ្នាទេ។")}</td></tr>}
                </tbody>
              </table>
            </div>
            {data && data.total > PAGE_SIZE && (
              <div className="flex items-center justify-between mt-4 text-sm">
                <span className="text-gray-400">{t(`${data.total} employees`, `និយោជិត ${data.total} នាក់`)}</span>
                <span className="flex items-center gap-2">
                  <button type="button" className={btn} disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>{t("Previous", "មុន")}</button>
                  <span>{filters.page} / {pages(data.total)}</span>
                  <button type="button" className={btn} disabled={filters.page >= pages(data.total)} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>{t("Next", "បន្ទាប់")}</button>
                </span>
              </div>
            )}
          </>
        )}
      </section>

      {adding && <EmployeeDialog t={t} isKhmer={isKhmer} meta={meta} onClose={() => setAdding(false)} onDone={(out) => { setAdding(false); setMsg(t(`Employee ${out.number} added.`, `បានបន្ថែមនិយោជិត ${out.number}។`)); load(); }} />}
    </div>
  );
}
