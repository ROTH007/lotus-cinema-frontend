// Staff account lifecycle screens: the Actions menu, the confirmation dialog (impact, reason, typed name, your own password,
// temporary password), the one-time temporary password view and the history list.
// Reusable: the Manager Access page uses them today, the HR Portal will mount the same components. Dark theme, English and Khmer.
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Eye, EyeOff, KeyRound, Loader2, MoreHorizontal, History as HistoryIcon, LogOut, PauseCircle, PlayCircle, UserX, X } from "lucide-react";
import { UsersAPI } from "../../api/client";
import {
  ACTIONS, REASON_MIN, REASON_MAX, MIN_PASSWORD, MAX_PASSWORD, needsReauth, needsUsername, needsNewPassword, passwordProblem, accountMessage, eventLabel,
} from "./accountShared";

const fieldCls = "w-full min-h-11 rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 disabled:opacity-50";
const btn = "min-h-11 px-4 rounded-xl text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40 disabled:cursor-not-allowed";
const label = (a, t) => t(ACTIONS[a].en, ACTIONS[a].km);
const ICONS = { suspend: PauseCircle, reactivate: PlayCircle, deactivate: UserX, "reset-password": KeyRound, "revoke-sessions": LogOut, history: HistoryIcon };

/* ---------------- a dialog: focus goes in, Tab stays inside, Escape closes, focus goes back ---------------- */
export function Modal({ title, onClose, busy, wide, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const before = document.activeElement;
    const first = ref.current?.querySelector("[data-autofocus]") || ref.current?.querySelector("button, [href], input, select, textarea");
    first?.focus();
    const key = (e) => {
      if (e.key === "Escape" && !busy) return onClose();
      if (e.key !== "Tab") return;
      const items = [...ref.current.querySelectorAll("button:not([disabled]), [href], input:not([disabled]), select, textarea:not([disabled])")];
      if (!items.length) return;
      const [a, z] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); before?.focus?.(); };
  }, [busy, onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70">
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`w-full ${wide ? "max-w-2xl" : "max-w-lg"} max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#0F1422] border border-white/10 p-5 sm:p-6 shadow-2xl`}>
        <h2 id={titleId} className="text-xl font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/* ---------------- the Actions menu ---------------- */
export function AccountActions({ t, user, actions, disabled, onPick }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const btnRef = useRef(null);
  const menuId = useId();
  const close = useCallback((back) => { setOpen(false); if (back) btnRef.current?.focus(); }, []);
  useEffect(() => {
    if (!open) return;
    const items = () => [...wrap.current.querySelectorAll('[role="menuitem"]')];
    items()[0]?.focus();
    const outside = (e) => { if (!wrap.current?.contains(e.target)) close(false); };
    const key = (e) => {
      const list = items();
      const i = list.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "ArrowDown") { e.preventDefault(); list[(i + 1) % list.length]?.focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); list[(i - 1 + list.length) % list.length]?.focus(); }
      else if (e.key === "Home") { e.preventDefault(); list[0]?.focus(); }
      else if (e.key === "End") { e.preventDefault(); list.at(-1)?.focus(); }
      else if (e.key === "Tab") close(false);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", key); };
  }, [open, close]);
  if (!actions.length) return null;
  return (
    <div ref={wrap} className="relative inline-block text-left">
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t(`Actions for ${user.username}`, `សកម្មភាពសម្រាប់ ${user.username}`)}
        onClick={() => setOpen((o) => !o)}
        data-testid={`actions-${user.id}`}
        className={`${btn} border border-white/15 hover:bg-white/5 px-3 inline-flex items-center gap-2`}
      >
        <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
        <span className="hidden sm:inline">{t("Actions", "សកម្មភាព")}</span>
      </button>
      {open && (
        <ul id={menuId} role="menu" aria-label={t("Account actions", "សកម្មភាពលើគណនី")} className="absolute right-0 z-30 mt-2 w-60 rounded-xl bg-[#0F1422] border border-white/15 shadow-2xl py-1">
          {actions.map((a) => {
            const Icon = ICONS[a];
            const danger = ACTIONS[a].danger && a !== "history";
            return (
              <li key={a} role="none" className={a === "deactivate" ? "border-t border-white/10 mt-1 pt-1" : ""}>
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  data-testid={`action-${a}`}
                  onClick={() => { close(false); onPick(a); }}
                  className={`w-full min-h-11 px-3 flex items-center gap-3 text-left text-sm hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none ${danger && (a === "deactivate") ? "text-red-300" : ""}`}
                >
                  <Icon className="w-4 h-4 flex-none" aria-hidden="true" />
                  {label(a, t)}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------------- confirm an action ---------------- */
const WHAT = {
  suspend: ["will be signed out everywhere and cannot sign in until you reactivate the account. Sales, bookings and history stay as they are.", "នឹងត្រូវចាកចេញពីគ្រប់ឧបករណ៍ ហើយមិនអាចចូលបានរហូតដល់អ្នកបើកគណនីឡើងវិញ។ ការលក់ ការកក់ និងប្រវត្តិនៅដដែល។"],
  reactivate: ["can sign in again. Sessions that were ended stay ended: they sign in again with their password.", "អាចចូលបានម្តងទៀត។ សម័យចូលដែលត្រូវបានបញ្ចប់នៅតែបញ្ចប់៖ ត្រូវចូលម្ដងទៀតដោយពាក្យសម្ងាត់។"],
  deactivate: ["will be signed out everywhere and cannot sign in. The account stays for the records and can be reactivated later with a new temporary password.", "នឹងត្រូវចាកចេញពីគ្រប់ឧបករណ៍ ហើយមិនអាចចូលបាន។ គណនីនៅរក្សាទុកសម្រាប់កំណត់ត្រា ហើយអាចបើកឡើងវិញជាមួយពាក្យសម្ងាត់បណ្ដោះអាសន្នថ្មី។"],
  "reset-password": ["will be signed out everywhere and the old password stops working. They sign in with a temporary password and must choose their own before they can do anything else.", "នឹងត្រូវចាកចេញពីគ្រប់ឧបករណ៍ ហើយពាក្យសម្ងាត់ចាស់លែងប្រើបាន។ ពួកគេចូលដោយពាក្យសម្ងាត់បណ្ដោះអាសន្ន ហើយត្រូវជ្រើសពាក្យសម្ងាត់ផ្ទាល់ខ្លួនមុនធ្វើអ្វីផ្សេង។"],
  "revoke-sessions": ["will be signed out on every device now. They can sign in again with their password.", "នឹងត្រូវចាកចេញពីគ្រប់ឧបករណ៍ឥឡូវនេះ។ ពួកគេអាចចូលម្ដងទៀតដោយពាក្យសម្ងាត់។"],
};

export function LifecycleDialog({ t, user, action, onClose, onDone }) {
  const reauth = needsReauth(action, user);
  const typed = needsUsername(action, user);
  const mustSetPassword = needsNewPassword(action, user);
  const [impact, setImpact] = useState(null);
  const [reason, setReason] = useState("");
  const [username, setUsername] = useState("");
  const [actorPassword, setActorPassword] = useState("");
  const [alsoReset, setAlsoReset] = useState(false); // reactivating a suspended account may also replace the password
  const [mode, setMode] = useState("generate"); // generate | type
  const [own, setOwn] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    UsersAPI.impact(user.id).then((r) => live && setImpact(r)).catch((e) => live && setErr(accountMessage(e, t)));
    return () => { live = false; };
  }, [user.id, t]);

  const setsPassword = mustSetPassword || (action === "reactivate" && alsoReset);
  const open = impact?.openVoidRequests || { pending: 0, awaitingRefund: 0 };
  const hasOpen = open.pending > 0 || open.awaitingRefund > 0;
  const blocked =
    (action === "deactivate" && (impact?.deactivateBlockers || []).length > 0) ||
    ((action === "suspend" || action === "deactivate") && impact?.lastActiveSuperadmin === true);
  const ownProblem = setsPassword && mode === "type" ? passwordProblem(own, [user.username, user.email]) : null;
  const ready =
    !!impact && !blocked && !busy &&
    reason.trim().length >= REASON_MIN && reason.trim().length <= REASON_MAX &&
    (!typed || username === user.username) &&
    (!reauth || actorPassword.length > 0) &&
    (!setsPassword || mode === "generate" || (own.length > 0 && !ownProblem));

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setErr("");
    try {
      const body = { reason: reason.trim() };
      if (typed) body.confirmUsername = username;
      if (reauth) body.actorPassword = actorPassword;
      if (setsPassword) { if (mode === "generate") body.generate = true; else body.temporaryPassword = own; }
      const r = await UsersAPI.lifecycle(user.id, action, body);
      setActorPassword("");
      setOwn("");
      onDone(r);
    } catch (e2) {
      setErr(accountMessage(e2, t));
      setBusy(false);
    }
  };

  const what = WHAT[action];
  const danger = ACTIONS[action].danger;
  return (
    <Modal title={label(action, t)} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="mt-3 space-y-4" noValidate>
        <p className="text-[15px] text-gray-300"><b className="text-white">{user.username}</b> {t(what[0], what[1])}</p>

        {!impact && !err && <p className="text-sm text-gray-400 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> {t("Checking the account…", "កំពុងពិនិត្យគណនី…")}</p>}

        {hasOpen && (
          <div role="note" className={`rounded-xl border p-3 text-sm flex gap-2 ${action === "deactivate" ? "border-red-500/50 bg-red-500/10 text-red-200" : "border-amber-500/40 bg-amber-500/10 text-amber-200"}`}>
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-none" aria-hidden="true" />
            <span>
              {t(
                `This account has ${open.pending} void request(s) waiting for a manager and ${open.awaitingRefund} refund(s) waiting for this cashier. ${action === "deactivate" ? "Suspend it first, resolve them in Voids, then deactivate." : "They stay open: managers can reject, withdraw or hand them to another cashier in Voids."}`,
                `គណនីនេះមានសំណើលុបការលក់ ${open.pending} រង់ចាំអ្នកគ្រប់គ្រង និងការសងប្រាក់ ${open.awaitingRefund} រង់ចាំអ្នកគិតលុយនេះ។ ${action === "deactivate" ? "សូមផ្អាកសិន ដោះស្រាយក្នុង «ការលុបការលក់» រួចបិទគណនី។" : "វានៅបើក៖ អ្នកគ្រប់គ្រងអាចបដិសេធ ដកហូត ឬប្ដូរទៅអ្នកគិតលុយផ្សេងក្នុង «ការលុបការលក់»។"}`
              )}
            </span>
          </div>
        )}
        {impact?.lastActiveSuperadmin && (action === "suspend" || action === "deactivate") && (
          <p role="note" className="rounded-xl border border-red-500/50 bg-red-500/10 text-red-200 text-sm p-3">{accountMessage("LAST_SUPERADMIN", t)}</p>
        )}

        <div>
          <label htmlFor="lc-reason" className="block text-sm font-semibold mb-1">{t("Reason (kept in the audit record)", "មូលហេតុ (រក្សាទុកក្នុងកំណត់ត្រាសវនកម្ម)")}</label>
          <textarea id="lc-reason" data-autofocus rows={3} maxLength={REASON_MAX} value={reason} onChange={(e) => setReason(e.target.value)} className={`${fieldCls} py-2`} aria-describedby="lc-reason-help" />
          <p id="lc-reason-help" className="text-xs text-gray-400 mt-1">
            {t(`At least ${REASON_MIN} characters.`, `យ៉ាងតិច ${REASON_MIN} តួអក្សរ។`)} <span className={reason.trim().length >= REASON_MIN ? "text-emerald-400" : ""}>{reason.trim().length}/{REASON_MAX}</span>
          </p>
        </div>

        {setsPassword && (
          <fieldset className="rounded-xl border border-white/10 p-3">
            <legend className="text-sm font-semibold px-1">{t("Temporary password", "ពាក្យសម្ងាត់បណ្ដោះអាសន្ន")}</legend>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2 min-h-11"><input type="radio" name="lc-mode" checked={mode === "generate"} onChange={() => setMode("generate")} /> {t("Generate one for me", "បង្កើតឱ្យខ្ញុំ")}</label>
              <label className="flex items-center gap-2 min-h-11"><input type="radio" name="lc-mode" checked={mode === "type"} onChange={() => setMode("type")} /> {t("I will type one", "ខ្ញុំនឹងវាយខ្លួនឯង")}</label>
            </div>
            {mode === "type" && (
              <div className="mt-2">
                <div className="flex gap-2">
                  <input type={show ? "text" : "password"} value={own} onChange={(e) => setOwn(e.target.value)} autoComplete="new-password" spellCheck={false} aria-label={t("Temporary password", "ពាក្យសម្ងាត់បណ្ដោះអាសន្ន")} aria-invalid={!!ownProblem && own.length > 0} className={fieldCls} />
                  <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t("Hide", "លាក់") : t("Show", "បង្ហាញ")} className={`${btn} border border-white/15 px-3`}>{show ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}</button>
                </div>
                <p className={`text-xs mt-1 ${own && ownProblem ? "text-red-300" : "text-gray-400"}`}>
                  {own && ownProblem ? accountMessage(ownProblem, t) : t(`${MIN_PASSWORD} to ${MAX_PASSWORD} characters. A long sentence is a good password.`, `${MIN_PASSWORD} ដល់ ${MAX_PASSWORD} តួអក្សរ។ ប្រយោគវែងគឺជាពាក្យសម្ងាត់ល្អ។`)}
                </p>
              </div>
            )}
            <p className="text-xs text-gray-400 mt-2">{t("It works for 72 hours and only to choose a new password.", "វាប្រើបាន ៧២ ម៉ោង ហើយសម្រាប់តែជ្រើសពាក្យសម្ងាត់ថ្មីប៉ុណ្ណោះ។")}</p>
          </fieldset>
        )}
        {action === "reactivate" && user.status === "SUSPENDED" && (
          <label className="flex items-center gap-2 text-sm min-h-11"><input type="checkbox" checked={alsoReset} onChange={(e) => setAlsoReset(e.target.checked)} /> {t("Also give a new temporary password", "ផ្ដល់ពាក្យសម្ងាត់បណ្ដោះអាសន្នថ្មីផងដែរ")}</label>
        )}

        {typed && (
          <div>
            <label htmlFor="lc-user" className="block text-sm font-semibold mb-1">{t(`Type "${user.username}" to confirm`, `វាយ "${user.username}" ដើម្បីបញ្ជាក់`)}</label>
            <input id="lc-user" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" spellCheck={false} className={fieldCls} />
          </div>
        )}
        {reauth && (
          <div>
            <label htmlFor="lc-pw" className="block text-sm font-semibold mb-1">{t("Your own password", "ពាក្យសម្ងាត់របស់អ្នក")}</label>
            <input id="lc-pw" type="password" value={actorPassword} onChange={(e) => setActorPassword(e.target.value)} autoComplete="current-password" className={fieldCls} />
            <p className="text-xs text-gray-400 mt-1">{t("Asked again because this changes who can sign in.", "សួរម្តងទៀត ព្រោះវាប្ដូរអ្នកដែលអាចចូលបាន។")}</p>
          </div>
        )}

        {err && <p role="alert" className="text-sm text-red-300">{err}</p>}

        <div className="flex flex-wrap justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className={`${btn} border border-white/15 hover:bg-white/5`}>{t("Cancel", "បោះបង់")}</button>
          <button type="submit" disabled={!ready} data-testid="lifecycle-confirm" className={`${btn} text-white inline-flex items-center gap-2 ${danger ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"}`}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} {t(ACTIONS[action].confirmEn, ACTIONS[action].confirmKm)}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- the temporary password, shown once ---------------- */
export function TemporaryPasswordDialog({ t, user, result, onClose }) {
  const [copied, setCopied] = useState(false);
  const pw = result.temporaryPassword;
  const copy = async () => {
    try { await navigator.clipboard.writeText(pw); setCopied(true); } catch { setCopied(false); }
  };
  const until = result.temporaryPasswordExpiresAt ? new Date(result.temporaryPasswordExpiresAt).toLocaleString() : "";
  return (
    <Modal title={t("Temporary password", "ពាក្យសម្ងាត់បណ្ដោះអាសន្ន")} onClose={onClose}>
      <p className="mt-3 text-[15px] text-gray-300">{t(`Give this to ${user.username} in person or by a private message.`, `ប្រគល់ពាក្យសម្ងាត់នេះឱ្យ ${user.username} ដោយផ្ទាល់ ឬតាមសារឯកជន។`)}</p>
      <div className="mt-4 rounded-xl bg-[#0B0E17] border border-white/15 p-4 flex items-center justify-between gap-3">
        <code className="text-lg sm:text-xl font-mono tracking-wide break-all select-all" data-testid="temp-password">{pw}</code>
        <button type="button" onClick={copy} className={`${btn} border border-white/15 hover:bg-white/5 inline-flex items-center gap-2 flex-none`} data-autofocus>
          {copied ? <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />} {copied ? t("Copied", "បានចម្លង") : t("Copy", "ចម្លង")}
        </button>
      </div>
      <p role="note" className="mt-3 text-sm text-amber-200 flex gap-2"><AlertTriangle className="w-4 h-4 mt-0.5 flex-none" aria-hidden="true" />
        {t(`Shown once. It will not be shown again and is not stored anywhere readable. ${user.username} must set a new password when they sign in${until ? `; this one stops working on ${until}` : ""}.`,
          `បង្ហាញតែម្ដង។ វានឹងមិនបង្ហាញម្ដងទៀតទេ ហើយមិនត្រូវបានរក្សាទុកក្នុងទម្រង់អាចអានបានទេ។ ${user.username} ត្រូវកំណត់ពាក្យសម្ងាត់ថ្មីពេលចូល${until ? `; ពាក្យសម្ងាត់នេះលែងប្រើបានពី ${until}` : ""}។`)}
      </p>
      <div className="flex justify-end mt-5"><button type="button" onClick={onClose} className={`${btn} bg-white text-[#07080C] hover:bg-gray-200`}>{t("I have given it. Close", "ខ្ញុំបានប្រគល់ហើយ។ បិទ")}</button></div>
    </Modal>
  );
}

/* ---------------- history ---------------- */
function detailText(e, t) {
  const d = e.detail || {};
  const bits = [];
  if (d.reason) bits.push(`“${d.reason}”`);
  if (d.from && d.to && d.from !== d.to) bits.push(`${d.from} → ${d.to}`);
  if (e.action === "USER_ROLE_CHANGED" && d.from && d.to) bits.push(`${d.from} → ${d.to}`);
  if (d.passwordReplaced || d.passwordReplaced === true) bits.push(t("password replaced", "បានជំនួសពាក្យសម្ងាត់"));
  if (d.code) bits.push(d.code);
  return bits.join(" · ");
}

export function AccountHistory({ t, user, onClose }) {
  const [events, setEvents] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    UsersAPI.history(user.id).then((r) => live && setEvents(r.events || [])).catch((e) => live && setErr(accountMessage(e, t)));
    return () => { live = false; };
  }, [user.id, t]);
  return (
    <Modal title={t(`History: ${user.username}`, `ប្រវត្តិ៖ ${user.username}`)} onClose={onClose} wide>
      <div className="mt-3">
        {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
        {!events && !err && <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>}
        {events && events.length === 0 && <p className="text-sm text-gray-400 py-6 text-center">{t("Nothing recorded yet.", "មិនទាន់មានកំណត់ត្រាទេ។")}</p>}
        {events && events.length > 0 && (
          <ol className="divide-y divide-white/10" data-testid="history-list">
            {events.map((e) => (
              <li key={e.id} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold flex items-center gap-2">
                    <span className={`inline-block w-2 h-2 rounded-full ${e.severity === "ALERT" ? "bg-red-500" : e.severity === "WARN" ? "bg-amber-400" : "bg-emerald-400"}`} aria-hidden="true" />
                    {eventLabel(e.action, t)}
                  </p>
                  <time className="text-xs text-gray-400" dateTime={e.at}>{new Date(e.at).toLocaleString()}</time>
                </div>
                <p className="text-sm text-gray-400 mt-0.5">{e.actor ? t(`by ${e.actor.name}`, `ដោយ ${e.actor.name}`) : t("by the system", "ដោយប្រព័ន្ធ")}{e.ip ? ` · ${e.ip}` : ""}</p>
                {detailText(e, t) && <p className="text-sm text-gray-300 mt-1 break-words">{detailText(e, t)}</p>}
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="flex justify-end mt-5"><button type="button" onClick={onClose} className={`${btn} border border-white/15 hover:bg-white/5 inline-flex items-center gap-2`}><X className="w-4 h-4" aria-hidden="true" />{t("Close", "បិទ")}</button></div>
    </Modal>
  );
}
