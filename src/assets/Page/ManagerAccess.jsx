// Superadmin → Manager Access: every staff account, its role and the cinema a manager is limited to, plus adding an account.
// The server checks the role on every call and refuses SUPERADMIN accounts and self-changes; this screen only mirrors that.
import React, { useCallback, useEffect, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { UsersAPI } from "../../api/client";
import { closureError, cinemaOptions, takesCinema, cinemaIdFor, assignmentReady } from "./closureShared";
import { AccountActions, LifecycleDialog, TemporaryPasswordDialog, AccountHistory } from "./AccountDialogs";
import { STATUS_BADGE, STATUS_FILTERS, actionsFor, passwordProblem, accountMessage, MIN_PASSWORD, MAX_PASSWORD } from "./accountShared";

// Temporary home for till accounts, until the HR Portal exists.
const roleLabel = (r, t) => ({ MANAGER: t("Manager", "អ្នកគ្រប់គ្រង"), HR: t("HR officer", "មន្ត្រីធនធានមនុស្ស"), TICKET_STAFF: t("Ticket staff", "បុគ្គលិកលក់សំបុត្រ"), POS_STAFF: t("POS staff (till)", "បុគ្គលិកម៉ាស៊ីនលក់"), CUSTOMER: t("Customer", "អតិថិជន") })[r] || r;
import { ConfirmDialog } from "./SuperadminShell";

const ROLE_OPTIONS = ["MANAGER", "TICKET_STAFF", "POS_STAFF", "HR", "CUSTOMER"];
const CREATE_ROLES = ["MANAGER", "TICKET_STAFF", "POS_STAFF", "HR"];
const ALL = ""; // select value for "all cinemas" (head manager)
const fieldCls = "w-full min-h-11 rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 disabled:opacity-50";
const btn = "min-h-11 px-4 rounded-xl text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40 disabled:cursor-not-allowed";

export default function ManagerAccess({ t, branches, currentUserId }) {
  const [staff, setStaff] = useState(null);
  const [draft, setDraft] = useState({}); // user id -> { role, cinema }
  const [confirm, setConfirm] = useState(null); // { title, body, run }
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState("ALL"); // status filter
  const [life, setLife] = useState(null); // { user, action } while a lifecycle dialog is open
  const [temp, setTemp] = useState(null); // { user, result } while the one-time temporary password is shown
  const [hist, setHist] = useState(null); // the account whose history is open

  const load = useCallback(async () => {
    try {
      const r = await UsersAPI.staff();
      setStaff(r.users || []);
    } catch (e) {
      setStaff([]);
      setMsg({ ok: false, text: closureError(e, t) });
    }
  }, [t]);
  useEffect(() => {
    load();
  }, [load]);

  const options = cinemaOptions(branches);
  const labelOf = (id) => options.find((o) => o.id === id)?.label || `#${id}`;
  const roleName = (r) => ({ MANAGER: t("Manager", "អ្នកគ្រប់គ្រង"), HR: t("HR officer", "មន្ត្រីធនធានមនុស្ស"), TICKET_STAFF: t("Ticket staff", "បុគ្គលិកលក់សំបុត្រ"), POS_STAFF: t("POS staff (till)", "បុគ្គលិកម៉ាស៊ីនលក់"), CUSTOMER: t("Customer", "អតិថិជន"), SUPERADMIN: t("Superadmin", "សុបើរអេដមីន") })[r] || r;
  const current = (u) => ({ role: u.role, cinema: u.cinemaId == null ? ALL : String(u.cinemaId) });
  const valueOf = (u) => draft[u.id] || current(u);
  const changed = (u) => {
    const v = valueOf(u);
    const c = current(u);
    return v.role !== c.role || (takesCinema(v.role) && v.cinema !== c.cinema);
  };
  const ready = (u) => assignmentReady(valueOf(u).role, valueOf(u).cinema); // a till needs a cinema

  const askSave = (u) => {
    const v = valueOf(u);
    const cinemaId = cinemaIdFor(v.role, v.cinema);
    const body =
      v.role === "POS_STAFF"
        ? t(`${u.username} will sell at the till of ${labelOf(cinemaId)} only, from their next request.`, `${u.username} នឹងលក់នៅម៉ាស៊ីនលក់របស់ ${labelOf(cinemaId)} ប៉ុណ្ណោះ ចាប់ពីសំណើបន្ទាប់។`)
        : v.role !== "MANAGER"
        ? t(`${u.username} will become ${roleName(v.role)}. Any cinema limit is removed.`, `${u.username} នឹងក្លាយជា ${roleName(v.role)}។ ការកំណត់រោងភាពយន្តត្រូវលុបចោល។`)
        : cinemaId === null
          ? t(`${u.username} will be a manager of all cinemas.`, `${u.username} នឹងជាអ្នកគ្រប់គ្រងគ្រប់រោង។`)
          : t(`${u.username} will see and change only ${labelOf(cinemaId)}, from their next request.`, `${u.username} នឹងឃើញ និងកែបានតែ ${labelOf(cinemaId)} ចាប់ពីសំណើបន្ទាប់។`);
    setConfirm({
      title: t("Change this account?", "ផ្លាស់ប្ដូរគណនីនេះ?"),
      body,
      confirmLabel: t("Save change", "រក្សាទុក"),
      danger: v.role === "MANAGER" ? cinemaId === null : v.role !== "POS_STAFF",
      run: async () => {
        await UsersAPI.setRole(u.id, { role: v.role, cinemaId });
        setDraft((d) => {
          const next = { ...d };
          delete next[u.id];
          return next;
        });
        await load();
        setMsg({ ok: true, text: t(`${u.username} saved.`, `${u.username} បានរក្សាទុក។`) });
      },
    });
  };

  const pick = (u, action) => (action === "history" ? setHist(u) : setLife({ user: u, action }));
  const lifeDone = async (r) => {
    const { user, action } = life;
    setLife(null);
    await load();
    setMsg({ ok: true, text: t(`${user.username}: done.`, `${user.username}៖ រួចរាល់។`) });
    if (r.temporaryPassword) setTemp({ user, result: r });
    return action;
  };
  const shown = (staff || []).filter((u) => filter === "ALL" || u.status === filter);
  const countOf = (s) => (staff || []).filter((u) => s === "ALL" || u.status === s).length;

  const runConfirm = async () => {
    setBusy(true);
    try {
      await confirm.run();
      setConfirm(null);
    } catch (e) {
      setConfirm(null);
      setMsg({ ok: false, text: closureError(e, t) });
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="access-title" className="bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="access-title" className="text-xl font-bold">{t("Manager access", "សិទ្ធិអ្នកគ្រប់គ្រង")}</h2>
          <p className="text-sm text-gray-400 mt-1">
            {t("A manager limited to one cinema sees and changes only that cinema.", "អ្នកគ្រប់គ្រងដែលកំណត់ទៅរោងមួយ ឃើញ និងកែបានតែរោងនោះ។")}
          </p>
        </div>
        <button type="button" onClick={() => setAdding(true)} className={`${btn} bg-red-600 hover:bg-red-700 text-white flex items-center gap-2`}>
          <UserPlus className="w-4 h-4" aria-hidden="true" /> {t("Add account", "បន្ថែមគណនី")}
        </button>
      </div>

      {msg && <p role="status" className={`text-sm mt-4 ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.text}</p>}

      {staff && staff.length > 0 && (
        <div role="group" aria-label={t("Filter by status", "ត្រងតាមស្ថានភាព")} className="flex flex-wrap gap-2 mt-4">
          {STATUS_FILTERS.map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} data-testid={`filter-${s}`}
              className={`min-h-11 px-4 rounded-full text-sm font-semibold border focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${filter === s ? "bg-white text-[#07080C] border-white" : "border-white/20 hover:bg-white/5"}`}>
              {s === "ALL" ? t("All", "ទាំងអស់") : t(STATUS_BADGE[s].en, STATUS_BADGE[s].km)} <span className="opacity-70">({countOf(s)})</span>
            </button>
          ))}
        </div>
      )}

      {!staff ? (
        <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
      ) : staff.length === 0 ? (
        <p className="text-sm text-gray-400 py-10 text-center">{t("No staff accounts yet.", "មិនទាន់មានគណនីបុគ្គលិកទេ។")}</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-gray-400 py-10 text-center">{t("No accounts with this status.", "គ្មានគណនីដែលមានស្ថានភាពនេះទេ។")}</p>
      ) : (
        <div className="overflow-x-auto mt-5">
          <table className="w-full text-[15px] text-left min-w-[860px]">
            <caption className="sr-only">{t("Staff accounts", "គណនីបុគ្គលិក")}</caption>
            <thead className="text-xs uppercase tracking-wide text-gray-400">
              <tr>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Account", "គណនី")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Role", "តួនាទី")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Cinema", "រោងភាពយន្ត")}</th>
                <th scope="col" className="py-3 pr-3 font-semibold">{t("Status", "ស្ថានភាព")}</th>
                <th scope="col" className="py-3 font-semibold"><span className="sr-only">{t("Action", "សកម្មភាព")}</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => {
                const v = valueOf(u);
                const locked = u.role === "SUPERADMIN";
                const self = u.id === currentUserId;
                return (
                  <tr key={u.id} data-staff-id={u.id} className="border-t border-white/10 align-middle">
                    <td className="py-3 pr-3">
                      <p className="font-semibold">{u.username}{self && <span className="ml-2 text-xs text-gray-400">({t("you", "អ្នក")})</span>}</p>
                      <p className="text-xs text-gray-400">{u.email}</p>
                    </td>
                    <td className="py-3 pr-3">
                      {locked ? (
                        <span className="text-sm text-red-300">{t("Superadmin (locked)", "សុបើរអេដមីន (ចាក់សោ)")}</span>
                      ) : (
                        <select
                          aria-label={t(`Role for ${u.username}`, `តួនាទីសម្រាប់ ${u.username}`)}
                          value={v.role}
                          disabled={self || busy}
                          onChange={(e) => setDraft((d) => ({ ...d, [u.id]: { role: e.target.value, cinema: takesCinema(e.target.value) ? v.cinema : ALL } }))}
                          className={`${fieldCls} max-w-[220px]`}
                        >
                          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{roleName(r)}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      {locked || !takesCinema(v.role) ? (
                        <span className="text-sm text-gray-500">—</span>
                      ) : (
                        <select
                          aria-label={t(`Cinema for ${u.username}`, `រោងភាពយន្តសម្រាប់ ${u.username}`)}
                          value={v.cinema}
                          disabled={self || busy}
                          onChange={(e) => setDraft((d) => ({ ...d, [u.id]: { role: v.role, cinema: e.target.value } }))}
                          className={`${fieldCls} max-w-[260px]`}
                        >
                          {v.role === "MANAGER" ? <option value={ALL}>{t("All cinemas (head manager)", "គ្រប់រោង (អ្នកគ្រប់គ្រងទូទៅ)")}</option> : <option value={ALL} disabled>{t("Choose a cinema", "ជ្រើសរើសរោង")}</option>}
                          {options.map((o) => <option key={o.id} value={String(o.id)}>{o.label}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <span className={`inline-block text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${(STATUS_BADGE[u.status] || STATUS_BADGE.DEACTIVATED).cls}`} data-testid={`status-${u.id}`}>
                        {t((STATUS_BADGE[u.status] || { en: u.status }).en, (STATUS_BADGE[u.status] || { km: u.status }).km)}
                      </span>
                      {u.mustChangePassword && <span className="block text-xs text-amber-300 mt-1">{t("Must set a new password", "ត្រូវកំណត់ពាក្យសម្ងាត់ថ្មី")}</span>}
                      {u.status !== "ACTIVE" && u.statusReason && <span className="block text-xs text-gray-400 mt-1 max-w-[220px] truncate" title={u.statusReason}>{u.statusReason}</span>}
                      <span className="block text-xs text-gray-500 mt-1">{u.lastSignInAt ? t("Last sign-in", "ចូលចុងក្រោយ") + ": " + new Date(u.lastSignInAt).toLocaleDateString() : t("No sign-in yet", "មិនទាន់ចូល")}</span>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        {!locked && !self && u.status === "ACTIVE" && (
                          <button type="button" disabled={!changed(u) || !ready(u) || busy} onClick={() => askSave(u)} className={`${btn} bg-white text-[#07080C] hover:bg-gray-200`}>
                            {t("Save", "រក្សាទុក")}
                          </button>
                        )}
                        <AccountActions t={t} user={u} actions={actionsFor(u, { self })} disabled={busy} onPick={(a) => pick(u, a)} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        body={confirm?.body}
        confirmLabel={confirm?.confirmLabel}
        cancelLabel={t("Cancel", "បោះបង់")}
        danger={confirm?.danger}
        busy={busy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />

      {life && <LifecycleDialog t={t} user={life.user} action={life.action} onClose={() => setLife(null)} onDone={lifeDone} />}
      {temp && <TemporaryPasswordDialog t={t} user={temp.user} result={temp.result} onClose={() => setTemp(null)} />}
      {hist && <AccountHistory t={t} user={hist} onClose={() => setHist(null)} />}

      {adding && (
        <AddAccount
          t={t}
          options={options}
          onClose={() => setAdding(false)}
          onCreated={async (name) => {
            setAdding(false);
            await load();
            setMsg({ ok: true, text: t(`${name} was added.`, `${name} ត្រូវបានបន្ថែម។`) });
          }}
        />
      )}
    </section>
  );
}

// The add-account form. Superadmin accounts cannot be created here; the server refuses them too.
function AddAccount({ t, options, onClose, onCreated }) {
  const [form, setForm] = useState({ username: "", email: "", password: "", fullName: "", phone: "", role: "MANAGER", cinema: null }); // null: not chosen yet
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const weak = passwordProblem(form.password, [form.username.trim(), form.email.trim()]);
    if (weak) return setErr(accountMessage(weak, t));
    if (!form.username.trim() || !form.email.trim()) return setErr(t("Username and email are required.", "ត្រូវបញ្ចូលឈ្មោះអ្នកប្រើ និងអ៊ីមែល។"));
    if (takesCinema(form.role) && !form.cinema)
      return setErr(form.role === "POS_STAFF" ? t("Choose the cinema this till belongs to.", "ជ្រើសរើសរោងដែលម៉ាស៊ីនលក់នេះជាកម្មសិទ្ធិ។") : t("Choose a cinema, or All cinemas for a head manager.", "ជ្រើសរើសរោងភាពយន្ត ឬ គ្រប់រោងសម្រាប់អ្នកគ្រប់គ្រងទូទៅ។"));
    setBusy(true);
    setErr("");
    try {
      await UsersAPI.create({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        role: form.role,
        cinemaId: cinemaIdFor(form.role, form.cinema), // "all" = head manager (null)
      });
      await onCreated(form.username.trim());
    } catch (x) {
      setErr(closureError(x, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <form role="dialog" aria-modal="true" aria-labelledby="add-title" onSubmit={submit} className="w-full max-w-lg rounded-2xl bg-[#0F1422] border border-white/10 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <h2 id="add-title" className="text-xl font-bold">{t("Add account", "បន្ថែមគណនី")}</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block text-sm">{t("Username", "ឈ្មោះអ្នកប្រើ")}<input className={`${fieldCls} mt-1`} value={form.username} onChange={set("username")} required autoComplete="off" /></label>
          <label className="block text-sm">{t("Email", "អ៊ីមែល")}<input type="email" className={`${fieldCls} mt-1`} value={form.email} onChange={set("email")} required autoComplete="off" /></label>
          <label className="block text-sm">{t("Full name", "ឈ្មោះពេញ")}<input className={`${fieldCls} mt-1`} value={form.fullName} onChange={set("fullName")} /></label>
          <label className="block text-sm">{t("Phone", "លេខទូរសព្ទ")}<input className={`${fieldCls} mt-1`} value={form.phone} onChange={set("phone")} /></label>
          <label className="block text-sm sm:col-span-2">{t(`Temporary password (${MIN_PASSWORD}+ characters)`, `ពាក្យសម្ងាត់បណ្ដោះអាសន្ន (${MIN_PASSWORD} តួ+)`)}<input type="password" className={`${fieldCls} mt-1`} value={form.password} onChange={set("password")} required minLength={MIN_PASSWORD} maxLength={MAX_PASSWORD} autoComplete="new-password" aria-describedby="add-pw-help" /><span id="add-pw-help" className="block text-xs text-gray-400 mt-1">{t("They must replace it with their own when they first sign in (within 72 hours).", "ពួកគេត្រូវជំនួសវាដោយពាក្យសម្ងាត់ផ្ទាល់ខ្លួនពេលចូលលើកដំបូង (ក្នុង ៧២ ម៉ោង)។")}</span></label>
          <label className="block text-sm">{t("Role", "តួនាទី")}
            <select className={`${fieldCls} mt-1`} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value, cinema: null }))}>
              {CREATE_ROLES.map((r) => <option key={r} value={r}>{roleLabel(r, t)}</option>)}
            </select>
          </label>
          {takesCinema(form.role) && (
            <label className="block text-sm">{t("Cinema", "រោងភាពយន្ត")}
              <select className={`${fieldCls} mt-1`} value={form.cinema ?? ""} onChange={set("cinema")}>
                <option value="" disabled>{t("Choose a cinema", "ជ្រើសរើសរោង")}</option>
                {form.role === "MANAGER" && <option value="all">{t("All cinemas (head manager)", "គ្រប់រោង (អ្នកគ្រប់គ្រងទូទៅ)")}</option>}
                {options.map((o) => <option key={o.id} value={String(o.id)}>{o.label}</option>)}
              </select>
            </label>
          )}
        </div>
        {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={busy} className={`${btn} border border-white/15 hover:bg-white/5`}>{t("Cancel", "បោះបង់")}</button>
          <button type="submit" disabled={busy} className={`${btn} bg-red-600 hover:bg-red-700 text-white flex items-center gap-2`}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} {t("Create account", "បង្កើតគណនី")}
          </button>
        </div>
      </form>
    </div>
  );
}
