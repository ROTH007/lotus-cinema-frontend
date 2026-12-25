// One employee: profile, branch assignment (with history), linked account, audit history. HR and Superadmin see and change everything;
// a manager gets the roster view only (the server decides: this screen only asks for what the role may have).
import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Loader2, UserCog } from "lucide-react";
import { HrAPI } from "../../api/client";
import CardPanel from "./CardPanel";
import { AssignmentDialog, EmployeeDialog, EndDialog, LinkDialog } from "./HrDialogs";
import { ACCOUNT_ROLE, ACCOUNT_STATUS, DEPARTMENTS, STATUS, TYPES, branchName, displayName, eventLabel, hrError, label, note, reasonLabel, statusLabel, warningText } from "./hrShared";
import { formatShop } from "./posShared";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6 min-w-0";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-sm font-semibold disabled:opacity-50";
const chip = "inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold";
const Row = ({ k, v }) => (<div className="flex justify-between gap-4 py-1.5 border-b border-white/5 text-sm"><dt className="text-gray-400">{k}</dt><dd className="text-right font-medium break-words min-w-0">{v}</dd></div>);

export default function EmployeeDetail({ id, meta, t, isKhmer, role, onBack, onChanged, onGoAccess }) {
  const [emp, setEmp] = useState(null);
  const [asg, setAsg] = useState(null);
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);
  const [msg, setMsg] = useState(null);
  const [dialog, setDialog] = useState(null); // edit | transfer | correct | link | end
  const [busy, setBusy] = useState(false);
  const priv = meta.canSeePrivate;
  const canEdit = meta.canEdit;

  const load = useCallback(async () => {
    try {
      const { employee } = await HrAPI.get(id);
      setEmp(employee); setError(null);
      if (priv) {
        const [a, h] = await Promise.allSettled([HrAPI.assignments(id), HrAPI.history(id)]);
        setAsg(a.status === "fulfilled" ? a.value.assignments : []);
        setEvents(h.status === "fulfilled" ? h.value.events : []);
      }
    } catch (e) { setError(e); }
  }, [id, priv]);
  useEffect(() => { load(); }, [load]);

  const done = (text) => (out) => { setDialog(null); setMsg({ ok: true, text: typeof text === "function" ? text(out) : text }); load(); onChanged?.(); };
  const act = async (fn, text) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ ok: true, text }); await load(); onChanged?.(); } catch (e) { setMsg({ ok: false, text: hrError(e, t) }); } finally { setBusy(false); }
  };

  if (error && !emp) return (<div className={card} role="alert"><p className="text-red-400">{hrError(error, t)}</p><button type="button" className={`${btn} mt-3`} onClick={onBack}>{t("Back", "ត្រឡប់")}</button></div>);
  if (!emp) return <div className="flex justify-center py-16" role="status"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>;

  const ended = emp.status === "ENDED";
  const st = STATUS[emp.status];
  const warn = (emp.warnings || []);
  return (
    <div className="space-y-5" data-testid="hr-employee">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={`${btn} flex items-center gap-2`} onClick={onBack} data-testid="hr-back"><ArrowLeft className="w-4 h-4" aria-hidden="true" />{t("Employees", "និយោជិត")}</button>
        <h2 className="text-xl font-bold min-w-0 break-words">{displayName(emp, isKhmer)}</h2>
        <span className="text-sm text-gray-400" data-testid="hr-number">{emp.number}</span>
        <span className={`${chip} ${st.cls}`}>{statusLabel(emp.status, t)}</span>
        {canEdit && !ended && (
          <span className="ml-auto flex flex-wrap gap-2">
            <button type="button" className={btn} disabled={busy} onClick={() => act(() => HrAPI.setStatus(emp.id, emp.status === "ON_LEAVE" ? "ACTIVE" : "ON_LEAVE"), emp.status === "ON_LEAVE" ? t("Marked as active.", "បានកំណត់ថាកំពុងធ្វើការ។") : t("Marked as on leave.", "បានកំណត់ថាឈប់សម្រាក។"))} data-testid="hr-toggle-leave">
              {emp.status === "ON_LEAVE" ? t("Mark as active", "កំណត់ថាកំពុងធ្វើការ") : t("Mark as on leave", "កំណត់ថាឈប់សម្រាក")}
            </button>
            <button type="button" className={`${btn} border-red-500/40`} disabled={busy} onClick={() => setDialog("end")} data-testid="hr-end">{t("End employment", "បញ្ចប់ការងារ")}</button>
          </span>
        )}
      </div>

      {msg && <p role={msg.ok ? "status" : "alert"} data-testid="hr-message" className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-400"}`}>{msg.text}</p>}
      {warn.map((w) => <p key={w.code} role="status" data-testid={`hr-warning-${w.code}`} className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-200">{warningText(w, t, isKhmer, meta.branches)}</p>)}

      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="hr-profile" className={card} data-testid="hr-profile">
          <div className="flex items-center justify-between gap-2">
            <h3 id="hr-profile" className="text-base font-semibold">{t("Profile", "ប្រវត្តិរូប")}</h3>
            {canEdit && !ended && <button type="button" className={btn} onClick={() => setDialog("edit")} data-testid="hr-edit">{t("Edit", "កែប្រែ")}</button>}
          </div>
          <dl className="mt-3">
            <Row k={t("Name", "ឈ្មោះ")} v={emp.fullName} />
            {emp.fullNameKm ? <Row k={t("Name in Khmer", "ឈ្មោះជាអក្សរខ្មែរ")} v={<span lang="km">{emp.fullNameKm}</span>} /> : null}
            <Row k={t("Position", "មុខតំណែង")} v={emp.position} />
            <Row k={t("Department", "ផ្នែក")} v={label(DEPARTMENTS, emp.department, t)} />
            {priv && (
              <>
                <Row k={t("Employment type", "ប្រភេទការងារ")} v={label(TYPES, emp.employmentType, t)} />
                <Row k={t("Hire date", "ថ្ងៃជួល")} v={emp.hireDate} />
                {emp.endDate ? <Row k={t("Last day", "ថ្ងៃចុងក្រោយ")} v={emp.endDate} /> : null}
                <Row k={t("Phone", "ទូរស័ព្ទ")} v={emp.phone || "—"} />
                <Row k={t("Emergency contact", "អ្នកទំនាក់ទំនងបន្ទាន់")} v={emp.emergencyName ? `${emp.emergencyName}${emp.emergencyPhone ? ` · ${emp.emergencyPhone}` : ""}` : emp.emergencyPhone || "—"} />
              </>
            )}
          </dl>
          <p className="text-xs text-gray-500 mt-3">{priv ? note("private", t) : note("roster", t)}</p>
        </section>

        <section aria-labelledby="hr-branch" className={card} data-testid="hr-branch">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="hr-branch" className="text-base font-semibold">{t("Branch", "សាខា")}</h3>
            {canEdit && !ended && (
              <span className="flex gap-2">
                <button type="button" className={btn} onClick={() => setDialog("transfer")} data-testid="hr-transfer">{t("Transfer", "ផ្ទេរ")}</button>
                <button type="button" className={btn} onClick={() => setDialog("correct")} data-testid="hr-correct">{t("Correct current assignment", "កែការចាត់តាំងបច្ចុប្បន្ន")}</button>
              </span>
            )}
          </div>
          <p className="mt-3 text-lg font-semibold" data-testid="hr-current-branch">{ended ? t("Employment ended", "ការងារបានបញ្ចប់") : branchName(emp.branch, t, isKhmer)}</p>
          {priv && emp.assignmentStart && !ended ? <p className="text-sm text-gray-400">{t(`Since ${emp.assignmentStart}`, `តាំងពី ${emp.assignmentStart}`)}</p> : null}
          {priv && (
            <ol className="mt-4 space-y-2" data-testid="hr-assignments" aria-label={t("Branch history", "ប្រវត្តិសាខា")}>
              {[...(asg || [])].reverse().map((a) => (
                <li key={a.id} className={`rounded-xl border px-3 py-2 text-sm ${a.voided ? "border-white/5 bg-black/20 text-gray-500" : "border-white/10 bg-black/20"}`} data-testid={a.voided ? "hr-assignment-voided" : "hr-assignment"}>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className={a.voided ? "line-through" : ""}>{a.headOffice ? t("Head office", "ការិយាល័យកណ្ដាល") : branchName(a.branch, t, isKhmer)}</strong>
                    <span className="text-gray-400">{a.startDate} → {a.endDate || t("now", "ឥឡូវ")}</span>
                    {a.voided && <span className={`${chip} bg-amber-500/10 text-amber-300 border-amber-500/30`}>{t("Corrected", "បានកែ")}</span>}
                    {a.correctsId && <span className={`${chip} bg-sky-500/10 text-sky-300 border-sky-500/30`}>{t("Correction", "ការកែ")}</span>}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{reasonLabel(a.reason, t)}{a.createdBy ? ` · ${a.createdBy}` : ""}</p>
                  {a.voided && <p className="text-xs text-amber-200/80 mt-0.5">{t("Voided by", "លុបដោយ")} {a.voided.by || "—"}: {a.voided.reason}</p>}
                </li>
              ))}
            </ol>
          )}
          {priv && <p className="text-xs text-gray-500 mt-3">{note("history", t)}</p>}
        </section>
      </div>

      {priv && <CardPanel t={t} emp={emp} canEdit={canEdit} onChanged={() => { load(); onChanged?.(); }} />}

      {priv && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section aria-labelledby="hr-account" className={card} data-testid="hr-account">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="hr-account" className="text-base font-semibold">{t("Sign-in account", "គណនីចូលប្រើ")}</h3>
              {canEdit && !ended && (emp.account
                ? <button type="button" className={btn} disabled={busy} onClick={() => act(() => HrAPI.unlink(emp.id), t("Account unlinked.", "បានផ្ដាច់គណនី។"))} data-testid="hr-unlink">{t("Unlink", "ផ្ដាច់")}</button>
                : <button type="button" className={btn} onClick={() => setDialog("link")} data-testid="hr-link">{t("Link an account", "ភ្ជាប់គណនី")}</button>)}
            </div>
            {emp.account ? (
              <dl className="mt-3" data-testid="hr-account-info">
                <Row k={t("Username", "ឈ្មោះអ្នកប្រើ")} v={emp.account.username} />
                <Row k={t("Role", "តួនាទី")} v={label(ACCOUNT_ROLE, emp.account.role, t)} />
                <Row k={t("Status", "ស្ថានភាព")} v={label(ACCOUNT_STATUS, emp.account.status, t)} />
              </dl>
            ) : <p className="mt-3 text-sm text-gray-400">{t("No sign-in account. This person is an HR record only.", "គ្មានគណនីចូលប្រើ។ បុគ្គលនេះគ្រាន់តែជាកំណត់ត្រា HR។")}</p>}
            {emp.account && role === "SUPERADMIN" && onGoAccess && (
              <button type="button" className={`${btn} mt-3 flex items-center gap-2`} onClick={onGoAccess} data-testid="hr-open-access"><UserCog className="w-4 h-4" aria-hidden="true" />{t("Open in Manager Access", "បើកក្នុង សិទ្ធិអ្នកគ្រប់គ្រង")}</button>
            )}
            <p className="text-xs text-gray-500 mt-3">{note("linking", t)}</p>
          </section>

          <section aria-labelledby="hr-history" className={card} data-testid="hr-history">
            <h3 id="hr-history" className="text-base font-semibold">{t("History", "ប្រវត្តិ")}</h3>
            <ul className="mt-3 space-y-1.5 max-h-72 overflow-y-auto">
              {(events || []).map((e, i) => (
                <li key={i} className="text-sm border-b border-white/5 pb-1.5">
                  <span className="font-semibold">{eventLabel(e.action, t)}</span>{" "}
                  <span className="text-gray-400">{e.actor || ""} · {formatShop(e.at)}</span>
                </li>
              ))}
              {events && !events.length && <li className="text-sm text-gray-500">{t("Nothing yet.", "មិនទាន់មាន។")}</li>}
            </ul>
          </section>
        </div>
      )}

      {dialog === "edit" && <EmployeeDialog t={t} isKhmer={isKhmer} meta={meta} employee={emp} onClose={() => setDialog(null)} onDone={done(t("Saved.", "បានរក្សាទុក។"))} />}
      {(dialog === "transfer" || dialog === "correct") && <AssignmentDialog t={t} isKhmer={isKhmer} meta={meta} employee={emp} mode={dialog} onClose={() => setDialog(null)} onDone={done(dialog === "correct" ? t("Assignment corrected. The wrong entry stays in the history.", "បានកែការចាត់តាំង។ ការបញ្ចូលខុសនៅក្នុងប្រវត្តិ។") : t("Transferred.", "បានផ្ទេរ។"))} />}
      {dialog === "link" && <LinkDialog t={t} employee={emp} onClose={() => setDialog(null)} onDone={done(t("Account linked. Its role, cinema and status were not changed.", "បានភ្ជាប់គណនី។ តួនាទី រោងភាពយន្ត និងស្ថានភាពរបស់វាមិនបានផ្លាស់ប្ដូរទេ។"))} />}
      {dialog === "end" && <EndDialog t={t} meta={meta} employee={emp} onClose={() => setDialog(null)} onDone={done((out) => (out && out.accountStillActive ? t("Employment ended. The sign-in account is still active: a Superadmin must deactivate it.", "បានបញ្ចប់ការងារ។ គណនីចូលប្រើនៅតែសកម្ម៖ Superadmin ត្រូវបិទវា។") : t("Employment ended.", "បានបញ្ចប់ការងារ។")))} />}
    </div>
  );
}
