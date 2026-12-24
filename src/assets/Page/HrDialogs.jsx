// HR dialogs: add / edit an employee, transfer or correct a branch assignment, link an account, end employment.
// Every dialog shows the server's answer in plain words (hrError) and changes nothing until the server says OK.
import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { HrAPI } from "../../api/client";
import { Modal } from "./AccountDialogs";
import { ACCOUNT_ROLE, DEPARTMENTS, TYPES, branchName, branchValue, hrError, label, note } from "./hrShared";
import { dayLabel, rosterNote, shiftError } from "./rosterShared";

const input = "w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-red-500";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";
const primary = "rounded-xl border border-red-500/50 bg-red-600/25 hover:bg-red-600/40 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";

function Field({ id, label: text, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-gray-300 mb-1">{text}</label>
      {children}
      {hint ? <p className="text-xs text-gray-500 mt-1">{hint}</p> : null}
    </div>
  );
}

function Footer({ t, busy, error, onClose, submitLabel, disabled }) {
  return (
    <>
      {error ? <p role="alert" className="text-sm text-red-400 mt-3" data-testid="hr-dialog-error">{error}</p> : null}
      <div className="flex justify-end gap-2 mt-5">
        <button type="button" className={btn} onClick={onClose} disabled={busy}>{t("Cancel", "បោះបង់")}</button>
        <button type="submit" className={primary} disabled={busy || disabled} data-testid="hr-dialog-submit">
          {busy ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" aria-hidden="true" /> : null}{submitLabel}
        </button>
      </div>
    </>
  );
}

// the branch choices: every branch, plus head office
function BranchSelect({ id, t, isKhmer, meta, value, onChange, skip }) {
  return (
    <select id={id} className={input} value={value} onChange={(e) => onChange(e.target.value)} data-testid={id}>
      <option value="">{t("Choose…", "ជ្រើសរើស…")}</option>
      {meta.branches.filter((b) => String(b.cinemaId) !== String(skip)).map((b) => <option key={b.cinemaId} value={b.cinemaId}>{branchName(b, t, isKhmer)}</option>)}
      {skip !== "head" ? <option value="head">{t("Head office", "ការិយាល័យកណ្ដាល")}</option> : null}
    </select>
  );
}

// onShifts: HR-2. A transfer, correction or ending that would leave planned shifts behind is answered 409 HAS_FUTURE_SHIFTS: the dialog then asks for an
// explicit confirmation (FutureShifts) and only a second, confirmed submit cancels them.
function useSubmit(t, run, onDone, onShifts) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { const out = await run(); onDone(out); } catch (err) {
      if (err && err.code === "HAS_FUTURE_SHIFTS" && onShifts) onShifts(err.data || {});
      else setError(shiftError(err, t));
    } finally { setBusy(false); }
  };
  return { busy, error, submit };
}

function FutureShifts({ t, info, ok, setOk }) {
  const list = info.shifts || [];
  return (
    <div role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm" data-testid="hr-future-shifts">
      <p className="font-semibold text-amber-200">{t(`${info.count} planned shift(s) would be left behind:`, `វេនដែលបានរៀបចំចំនួន ${info.count} នឹងត្រូវបន្សល់ទុក៖`)}</p>
      <ul className="mt-1 text-gray-300 list-disc pl-5">
        {list.map((s) => <li key={s.id}>{dayLabel(s.date, t)} {s.kind === "OFF" ? t("Day off", "ថ្ងៃឈប់សម្រាក") : `${s.startTime}–${s.endTime}${s.endDate !== s.date ? " +1" : ""}`}</li>)}
        {info.count > list.length && <li>{t(`and ${info.count - list.length} more`, `និងច្រើនទៀត ${info.count - list.length}`)}</li>}
      </ul>
      <label className="flex items-start gap-2 mt-2"><input type="checkbox" className="mt-1" checked={ok} onChange={(e) => setOk(e.target.checked)} data-testid="hr-future-shifts-ok" />{t("Cancel these shifts and continue", "បោះបង់វេនទាំងនេះ ហើយបន្ត")}</label>
      <p className="text-xs text-gray-400 mt-1">{rosterNote("futureShifts", t)}</p>
    </div>
  );
}

/* ---------------- add / edit ---------------- */
export function EmployeeDialog({ t, isKhmer, meta, employee, onClose, onDone }) {
  const editing = !!employee;
  const [f, setF] = useState(() => ({
    fullName: employee?.fullName || "", fullNameKm: employee?.fullNameKm || "", position: employee?.position || "", department: employee?.department || "",
    employmentType: employee?.employmentType || "FULL_TIME", hireDate: meta.today, cinema: "", phone: employee?.phone || "", emergencyName: employee?.emergencyName || "",
    emergencyPhone: employee?.emergencyPhone || "", userId: null,
  }));
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const [q, setQ] = useState("");
  const [accounts, setAccounts] = useState(null);
  useEffect(() => {
    if (editing) return undefined;
    let live = true;
    const timer = setTimeout(() => { HrAPI.linkCandidates(q).then((r) => live && setAccounts(r.accounts)).catch(() => live && setAccounts([])); }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [q, editing]);

  const { busy, error, submit } = useSubmit(t, () => {
    const body = { fullName: f.fullName, fullNameKm: f.fullNameKm || null, position: f.position, department: f.department, employmentType: f.employmentType, phone: f.phone || null, emergencyName: f.emergencyName || null, emergencyPhone: f.emergencyPhone || null };
    if (editing) return HrAPI.update(employee.id, body);
    return HrAPI.create({ ...body, hireDate: f.hireDate, cinemaId: branchValue(f.cinema), userId: f.userId || undefined });
  }, onDone);
  const ready = f.fullName.trim().length >= 2 && f.position.trim().length >= 2 && f.department && (editing || (f.cinema !== "" && f.hireDate));

  return (
    <Modal title={editing ? t("Edit employee", "កែប្រែនិយោជិត") : t("Add employee", "បន្ថែមនិយោជិត")} onClose={onClose} busy={busy} wide>
      <form onSubmit={submit} className="mt-4 space-y-3" data-testid="hr-employee-form">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="hr-name" label={t("Full name", "ឈ្មោះពេញ")}><input id="hr-name" data-autofocus className={input} value={f.fullName} onChange={set("fullName")} maxLength={120} /></Field>
          <Field id="hr-name-km" label={t("Name in Khmer (optional)", "ឈ្មោះជាអក្សរខ្មែរ (មិនបង្ខំ)")}><input id="hr-name-km" className={input} value={f.fullNameKm} onChange={set("fullNameKm")} maxLength={120} lang="km" /></Field>
          <Field id="hr-position" label={t("Position", "មុខតំណែង")}><input id="hr-position" className={input} value={f.position} onChange={set("position")} maxLength={80} /></Field>
          <Field id="hr-dept" label={t("Department", "ផ្នែក")}>
            <select id="hr-dept" className={input} value={f.department} onChange={set("department")}>
              <option value="">{t("Choose…", "ជ្រើសរើស…")}</option>
              {meta.departments.map((d) => <option key={d} value={d}>{label(DEPARTMENTS, d, t)}</option>)}
            </select>
          </Field>
          <Field id="hr-type" label={t("Employment type", "ប្រភេទការងារ")}>
            <select id="hr-type" className={input} value={f.employmentType} onChange={set("employmentType")}>{meta.employmentTypes.map((d) => <option key={d} value={d}>{label(TYPES, d, t)}</option>)}</select>
          </Field>
          {!editing && (
            <>
              <Field id="hr-hire" label={t("Hire date", "ថ្ងៃជួល")} hint={t("It cannot be changed later.", "មិនអាចផ្លាស់ប្ដូរនៅពេលក្រោយបានទេ។")}><input id="hr-hire" type="date" className={input} value={f.hireDate} max={meta.today} onChange={set("hireDate")} /></Field>
              <Field id="hr-branch" label={t("Branch", "សាខា")}><BranchSelect id="hr-branch" t={t} isKhmer={isKhmer} meta={meta} value={f.cinema} onChange={(v) => setF((x) => ({ ...x, cinema: v }))} /></Field>
            </>
          )}
        </div>
        <fieldset className="rounded-xl border border-white/10 p-3">
          <legend className="px-1 text-xs font-semibold text-gray-300">{t("Private contact details (optional)", "ព័ត៌មានទំនាក់ទំនងឯកជន (មិនបង្ខំ)")}</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field id="hr-phone" label={t("Phone", "ទូរស័ព្ទ")}><input id="hr-phone" className={input} value={f.phone} onChange={set("phone")} maxLength={30} inputMode="tel" /></Field>
            <Field id="hr-em-name" label={t("Emergency contact", "អ្នកទំនាក់ទំនងបន្ទាន់")}><input id="hr-em-name" className={input} value={f.emergencyName} onChange={set("emergencyName")} maxLength={120} /></Field>
            <Field id="hr-em-phone" label={t("Emergency phone", "ទូរស័ព្ទបន្ទាន់")}><input id="hr-em-phone" className={input} value={f.emergencyPhone} onChange={set("emergencyPhone")} maxLength={30} inputMode="tel" /></Field>
          </div>
          <p className="text-xs text-gray-500 mt-2">{note("private", t)}</p>
        </fieldset>
        {!editing && (
          <fieldset className="rounded-xl border border-white/10 p-3">
            <legend className="px-1 text-xs font-semibold text-gray-300">{t("Sign-in account (optional)", "គណនីចូលប្រើ (មិនបង្ខំ)")}</legend>
            <input className={input} placeholder={t("Search accounts by username or name", "ស្វែងរកគណនីតាមឈ្មោះអ្នកប្រើ")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Search accounts", "ស្វែងរកគណនី")} data-testid="hr-account-search" />
            <ul className="mt-2 max-h-36 overflow-y-auto divide-y divide-white/5" data-testid="hr-account-list">
              {(accounts || []).map((a) => (
                <li key={a.userId}>
                  <button type="button" onClick={() => setF((x) => ({ ...x, userId: x.userId === a.userId ? null : a.userId }))} aria-pressed={f.userId === a.userId}
                    className={`w-full text-left px-2 py-1.5 text-sm rounded-lg ${f.userId === a.userId ? "bg-red-600/25" : "hover:bg-white/5"}`}>
                    <span className="font-semibold">{a.username}</span> <span className="text-gray-400">{a.fullName}</span> <span className="text-xs text-gray-500">{label(ACCOUNT_ROLE, a.role, t)}</span>
                  </button>
                </li>
              ))}
              {accounts && !accounts.length && <li className="px-2 py-1.5 text-sm text-gray-500">{t("No unlinked staff account found.", "រកមិនឃើញគណនីបុគ្គលិកដែលមិនទាន់ភ្ជាប់ទេ។")}</li>}
            </ul>
            <p className="text-xs text-gray-500 mt-2">{note("linking", t)}</p>
          </fieldset>
        )}
        <Footer t={t} busy={busy} error={error} onClose={onClose} submitLabel={editing ? t("Save", "រក្សាទុក") : t("Add employee", "បន្ថែមនិយោជិត")} disabled={!ready} />
      </form>
    </Modal>
  );
}

/* ---------------- transfer / same-day correction ---------------- */
export function AssignmentDialog({ t, isKhmer, meta, employee, mode, onClose, onDone }) {
  const correcting = mode === "correct";
  const current = employee.branch ? String(employee.branch.cinemaId) : "head";
  const [cinema, setCinema] = useState("");
  const [date, setDate] = useState(meta.today);
  const [reason, setReason] = useState("");
  const minDate = employee.assignmentStart ? new Date(Date.parse(`${employee.assignmentStart}T00:00:00Z`) + 86400e3).toISOString().slice(0, 10) : undefined;
  const [shifts, setShifts] = useState(null); // HR-2: the planned shifts the server found, until the person confirms
  const [shiftsOk, setShiftsOk] = useState(false);
  const flag = shifts && shiftsOk ? { cancelFutureShifts: true } : {};
  useEffect(() => { setShifts(null); setShiftsOk(false); }, [cinema, date]); // the confirmation belongs to the list that was shown: a new branch or date asks again
  const { busy, error, submit } = useSubmit(t, () => (correcting
    ? HrAPI.correct(employee.id, { cinemaId: branchValue(cinema), reason, ...flag })
    : HrAPI.transfer(employee.id, { cinemaId: branchValue(cinema), effectiveDate: date, reason, ...flag })), onDone, setShifts);
  const ready = cinema !== "" && reason.trim().length >= (correcting ? 10 : 3) && (correcting || (date && date <= meta.today && (!minDate || date >= minDate)));
  const to = cinema === "head" ? null : meta.branches.find((b) => String(b.cinemaId) === cinema);

  return (
    <Modal title={correcting ? t("Correct current assignment", "កែការចាត់តាំងបច្ចុប្បន្ន") : t("Transfer to another branch", "ផ្ទេរទៅសាខាផ្សេង")} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="mt-4 space-y-3" data-testid="hr-assignment-form">
        <p className="text-sm text-gray-300">{t("Now at", "បច្ចុប្បន្ននៅ")}: <strong>{branchName(employee.branch, t, isKhmer)}</strong></p>
        {!correcting && minDate && minDate > meta.today && <p role="status" className="text-sm text-amber-200" data-testid="hr-asg-blocked">{hrError({ code: "SAME_DAY_TRANSFER" }, t)}</p>}
        <Field id="hr-asg-branch" label={correcting ? t("The right branch", "សាខាត្រឹមត្រូវ") : t("New branch", "សាខាថ្មី")}>
          <BranchSelect id="hr-asg-branch" t={t} isKhmer={isKhmer} meta={meta} value={cinema} onChange={setCinema} skip={current} />
        </Field>
        {!correcting && (
          <Field id="hr-asg-date" label={t("Effective date", "ថ្ងៃចូលជាធរមាន")} hint={t("The old assignment ends the day before.", "ការចាត់តាំងចាស់បញ្ចប់នៅថ្ងៃមុន។")}>
            <input id="hr-asg-date" type="date" className={input} value={date} min={minDate} max={meta.today} onChange={(e) => setDate(e.target.value)} />
          </Field>
        )}
        <Field id="hr-asg-reason" label={correcting ? t("What was wrong (10 characters or more)", "អ្វីដែលខុស (១០តួអក្សរឡើង)") : t("Reason", "មូលហេតុ")}>
          <textarea id="hr-asg-reason" data-autofocus className={input} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        {cinema !== "" && (
          <p className="text-sm text-amber-200" data-testid="hr-asg-summary">
            {correcting
              ? t(`The wrong entry stays in the history, marked as corrected. Same start date: ${branchName(employee.branch, t, isKhmer)} → ${branchName(to, t, isKhmer)}.`, `ការបញ្ចូលខុសនៅក្នុងប្រវត្តិ ដាក់សម្គាល់ថាបានកែ។ ថ្ងៃចាប់ផ្តើមដដែល៖ ${branchName(employee.branch, t, isKhmer)} → ${branchName(to, t, isKhmer)}។`)
              : t(`${branchName(employee.branch, t, isKhmer)} → ${branchName(to, t, isKhmer)} from ${date}.`, `${branchName(employee.branch, t, isKhmer)} → ${branchName(to, t, isKhmer)} ចាប់ពី ${date}។`)}
          </p>
        )}
        {shifts && <FutureShifts t={t} info={shifts} ok={shiftsOk} setOk={setShiftsOk} />}
        <p className="text-xs text-gray-500">{note("history", t)}</p>
        <Footer t={t} busy={busy} error={error} onClose={onClose} submitLabel={correcting ? t("Correct", "កែ") : t("Transfer", "ផ្ទេរ")} disabled={!ready || (!!shifts && !shiftsOk)} />
      </form>
    </Modal>
  );
}

/* ---------------- link an account ---------------- */
export function LinkDialog({ t, employee, onClose, onDone }) {
  const [q, setQ] = useState("");
  const [accounts, setAccounts] = useState(null);
  const [pick, setPick] = useState(null);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => { HrAPI.linkCandidates(q).then((r) => live && setAccounts(r.accounts)).catch(() => live && setAccounts([])); }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [q]);
  const { busy, error, submit } = useSubmit(t, () => HrAPI.link(employee.id, pick), onDone);
  return (
    <Modal title={t("Link a sign-in account", "ភ្ជាប់គណនីចូលប្រើ")} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="mt-4 space-y-3" data-testid="hr-link-form">
        <input data-autofocus className={input} placeholder={t("Search by username or name", "ស្វែងរកតាមឈ្មោះអ្នកប្រើ")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Search accounts", "ស្វែងរកគណនី")} />
        <ul className="max-h-48 overflow-y-auto divide-y divide-white/5" data-testid="hr-link-list">
          {(accounts || []).map((a) => (
            <li key={a.userId}>
              <button type="button" aria-pressed={pick === a.userId} onClick={() => setPick(a.userId)} className={`w-full text-left px-2 py-1.5 text-sm rounded-lg ${pick === a.userId ? "bg-red-600/25" : "hover:bg-white/5"}`}>
                <span className="font-semibold">{a.username}</span> <span className="text-gray-400">{a.fullName}</span> <span className="text-xs text-gray-500">{label(ACCOUNT_ROLE, a.role, t)}</span>
              </button>
            </li>
          ))}
          {accounts && !accounts.length && <li className="px-2 py-1.5 text-sm text-gray-500">{t("No unlinked staff account found.", "រកមិនឃើញគណនីបុគ្គលិកដែលមិនទាន់ភ្ជាប់ទេ។")}</li>}
        </ul>
        <p className="text-xs text-gray-500">{note("linking", t)}</p>
        <Footer t={t} busy={busy} error={error} onClose={onClose} submitLabel={t("Link account", "ភ្ជាប់គណនី")} disabled={!pick} />
      </form>
    </Modal>
  );
}

/* ---------------- end employment ---------------- */
export function EndDialog({ t, meta, employee, onClose, onDone }) {
  const [date, setDate] = useState(meta.today);
  const [reason, setReason] = useState("");
  const [sure, setSure] = useState(false);
  const [shifts, setShifts] = useState(null); // HR-2: planned shifts after the last day, until the person confirms
  const [shiftsOk, setShiftsOk] = useState(false);
  useEffect(() => { setShifts(null); setShiftsOk(false); }, [date]);
  const { busy, error, submit } = useSubmit(t, () => HrAPI.end(employee.id, { endDate: date, reason, ...(shifts && shiftsOk ? { cancelFutureShifts: true } : {}) }), onDone, setShifts);
  return (
    <Modal title={t("End employment", "បញ្ចប់ការងារ")} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="mt-4 space-y-3" data-testid="hr-end-form">
        <p className="text-sm text-amber-200">{note("endFinal", t)}</p>
        {employee.account && employee.account.status === "ACTIVE" && <p className="text-sm text-gray-300">{t("The linked sign-in account stays active until a Superadmin deactivates it in Manager Access.", "គណនីចូលប្រើដែលភ្ជាប់នៅតែសកម្មរហូតដល់ Superadmin បិទវាក្នុង សិទ្ធិអ្នកគ្រប់គ្រង។")}</p>}
        <Field id="hr-end-date" label={t("Last day of employment", "ថ្ងៃចុងក្រោយនៃការងារ")}><input id="hr-end-date" type="date" className={input} value={date} min={employee.hireDate} max={meta.today} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field id="hr-end-reason" label={t("Reason", "មូលហេតុ")}><textarea id="hr-end-reason" data-autofocus className={input} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-1" data-testid="hr-end-sure" />{t("I understand this cannot be undone.", "ខ្ញុំយល់ថាមិនអាចត្រឡប់វិញបានទេ។")}</label>
        {shifts && <FutureShifts t={t} info={shifts} ok={shiftsOk} setOk={setShiftsOk} />}
        <Footer t={t} busy={busy} error={error} onClose={onClose} submitLabel={t("End employment", "បញ្ចប់ការងារ")} disabled={!sure || reason.trim().length < 3 || !date || (!!shifts && !shiftsOk)} />
      </form>
    </Modal>
  );
}
