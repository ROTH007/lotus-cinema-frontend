// Manager → Kiosks: list, register, assign a branch, new setup code, lock, unlock, revoke.
// The server checks every action; a setup code lives only in this component's state.
import React, { useCallback, useEffect, useState } from "react";
import { Loader2, MonitorSmartphone, Plus, Search, Copy, Check, X } from "lucide-react";
import { BranchesAPI, KioskManagerAPI } from "../../api/client";
import { useLanguage } from "../../context/LanguageContext";
import { inputCls } from "./managerUtils";
import { kioskState, age } from "./systemStatusShared";
import { STATUSES, REASON_MAX, filterDevices, deviceBranch, branchFilterOptions, cinemaChoices, actionsFor, reasonOk, lockedUntilIso, errorText } from "./kioskDevices";

const field = `${inputCls} focus:!border-[#00D9FF]`;
const primary = "flex items-center justify-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed";
const quiet = "text-xs font-semibold bg-gray-800 text-gray-300 hover:text-white px-3 py-1.5 rounded-lg disabled:opacity-40";

function Dialog({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-700 bg-gray-900 p-5 space-y-4">
        <h3 className="font-bold break-words">{title}</h3>
        {children}
      </div>
    </div>
  );
}

function BranchSelect({ t, branches, value, onChange }) {
  return (
    <label className="block">
      <span className="text-xs text-gray-400">{t("Branch", "សាខា")}</span>
      <select className={field} value={value} onChange={(e) => onChange(e.target.value)} name="cinema">
        <option value="" disabled>
          {t("Choose a branch", "ជ្រើសរើសសាខា")}
        </option>
        {branches.map((b) => (
          <option key={b.cinemaId} value={b.cinemaId}>
            {t(b.name, b.nameKm || b.name)}
            {b.isActive ? "" : ` (${t("hidden", "លាក់")})`}
          </option>
        ))}
      </select>
      {!branches.length && (
        <span className="block text-xs text-yellow-400 mt-1">
          {t("No branch is linked to a cinema yet.", "មិនទាន់មានសាខាភ្ជាប់ទៅរោងភាពយន្តទេ។")}
        </span>
      )}
    </label>
  );
}

// Shown once: closing it drops the code, and there is no way to read it again.
function CodeDialog({ t, when, code, onClose }) {
  const [copied, setCopied] = useState(null); // true | false after a try
  const copy = () =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(code.setupCode))
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  return (
    <Dialog title={t(`Setup code for ${code.label}`, `កូដដំឡើងសម្រាប់ ${code.label}`)}>
      <p data-testid="setup-code" className="select-all break-all rounded-xl border border-[#00D9FF]/40 bg-[#00D9FF]/10 p-3 text-center font-mono text-lg text-[#00D9FF]">
        {code.setupCode}
      </p>
      <p className="text-xs text-yellow-400">
        {t(
          `Expires in 15 minutes (at ${when(code.expiresAt)}) and works once. It is shown only now.`,
          `ផុតកំណត់ក្នុង ១៥ នាទី (ម៉ោង ${when(code.expiresAt)}) ហើយប្រើបានតែម្តង។ បង្ហាញតែពេលនេះប៉ុណ្ណោះ។`
        )}
      </p>
      {copied === false && <p role="alert" className="text-xs text-red-400">{t("Could not copy. Select the code and copy it.", "មិនអាចចម្លងបានទេ។ សូមជ្រើសកូដ ហើយចម្លង។")}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={copy} className={`${quiet} flex items-center gap-1.5`}>
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? t("Copied", "បានចម្លង") : t("Copy", "ចម្លង")}
        </button>
        <button type="button" onClick={onClose} className={primary}>
          {t("Done", "រួចរាល់")}
        </button>
      </div>
    </Dialog>
  );
}

// Register, assign, lock and revoke share one dialog frame; `dialog.kind` picks the fields.
function ActionDialog({ t, isKhmer, dialog, branches, onClose, onDone, onFailed }) {
  const { kind, device } = dialog;
  const [name, setName] = useState("");
  const [cinemaId, setCinemaId] = useState(String(device?.cinema_id ?? ""));
  const [reason, setReason] = useState("");
  const [until, setUntil] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const label = device?.label;

  const titles = {
    register: t("Register a kiosk", "ចុះឈ្មោះម៉ាស៊ីន"),
    assign: t(`Branch for ${label}`, `សាខាសម្រាប់ ${label}`),
    lock: t(`Lock ${label}`, `ចាក់សោ ${label}`),
    revoke: t(`Revoke ${label}`, `ដកសិទ្ធិ ${label}`),
  };
  const ready = {
    register: !!name.trim() && !!cinemaId,
    assign: !!cinemaId && cinemaId !== String(device?.cinema_id ?? ""),
    lock: reasonOk(reason) && !!until,
    revoke: understood,
  }[kind];

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    let run;
    if (kind === "register") {
      run = async () => {
        const made = await KioskManagerAPI.register(name.trim(), Number(cinemaId));
        onDone(t("Kiosk registered.", "បានចុះឈ្មោះម៉ាស៊ីន។"), { ...made, label: name.trim() });
      };
    } else if (kind === "assign") {
      if (!confirm(t(`Change the branch of "${label}"?`, `ប្តូរសាខារបស់ "${label}"?`))) return;
      run = async () => {
        await KioskManagerAPI.assign(device.device_id, Number(cinemaId));
        onDone(t("Branch saved.", "បានរក្សាទុកសាខា។"));
      };
    } else if (kind === "lock") {
      const lockedUntil = lockedUntilIso(until);
      if (!lockedUntil) return setErr(t("Choose a time in the future.", "សូមជ្រើសពេលវេលានៅអនាគត។"));
      if (!confirm(t(`Lock "${label}"? It can't scan or print while locked.`, `ចាក់សោ "${label}"? វាមិនអាចស្កេន ឬបោះពុម្ពបានទេ ពេលជាប់សោ។`))) return;
      run = async () => {
        await KioskManagerAPI.lock(device.device_id, reason.trim(), lockedUntil);
        onDone(t("Kiosk locked.", "បានចាក់សោម៉ាស៊ីន។"));
      };
    } else {
      run = async () => {
        await KioskManagerAPI.revoke(device.device_id);
        onDone(t("Kiosk revoked.", "បានដកសិទ្ធិម៉ាស៊ីន។"));
      };
    }
    setBusy(true);
    try {
      await run();
    } catch (e2) {
      setErr(errorText(e2, isKhmer));
      setBusy(false);
      onFailed(); // the list may be out of date
    }
  };

  return (
    <Dialog title={titles[kind]} onClose={busy ? undefined : onClose}>
      <form onSubmit={submit} className="space-y-4">
        {kind === "register" && (
          <label className="block">
            <span className="text-xs text-gray-400">{t("Name", "ឈ្មោះ")}</span>
            <input autoFocus className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} name="label" />
          </label>
        )}
        {(kind === "register" || kind === "assign") && <BranchSelect t={t} branches={branches} value={cinemaId} onChange={setCinemaId} />}
        {kind === "lock" && (
          <>
            <label className="block">
              <span className="text-xs text-gray-400">{t("Reason", "មូលហេតុ")}</span>
              <textarea autoFocus className={`${field} min-h-[72px]`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={REASON_MAX} name="reason" />
              <span className="block text-right text-[11px] text-gray-500">
                {reason.length}/{REASON_MAX}
              </span>
            </label>
            <label className="block">
              <span className="text-xs text-gray-400">{t("Locked until", "ជាប់សោរហូតដល់")}</span>
              <input type="datetime-local" className={`${field} [color-scheme:dark]`} value={until} onChange={(e) => setUntil(e.target.value)} name="until" />
            </label>
          </>
        )}
        {kind === "revoke" && (
          <>
            <p className="rounded-xl border border-red-600/50 bg-red-600/10 p-3 text-sm text-red-300">
              {t(
                "This cannot be undone. The kiosk stops working for good, and its name stays taken.",
                "មិនអាចត្រឡប់វិញបានទេ។ ម៉ាស៊ីននេះនឹងឈប់ដំណើរការជាអចិន្ត្រៃយ៍ ហើយឈ្មោះរបស់វាមិនអាចប្រើម្តងទៀតបានទេ។"
              )}
            </p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="accent-red-600" />
              {t("I understand this cannot be undone", "ខ្ញុំយល់ថាមិនអាចត្រឡប់វិញបានទេ")}
            </label>
          </>
        )}
        {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className={quiet}>
            {t("Cancel", "បោះបង់")}
          </button>
          <button type="submit" disabled={!ready || busy} className={primary}>
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {kind === "register" ? t("Register", "ចុះឈ្មោះ") : kind === "lock" ? t("Lock", "ចាក់សោ") : kind === "revoke" ? t("Revoke", "ដកសិទ្ធិ") : t("Save", "រក្សាទុក")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

// A labelled line on narrow screens, a table cell from lg up.
function Cell({ label, children, className = "" }) {
  return (
    <td className={`flex justify-between gap-3 py-1 lg:table-cell lg:py-3 lg:pr-3 lg:align-top ${className}`}>
      <span className="text-xs text-gray-500 lg:hidden">{label}</span>
      <span className="min-w-0 break-words text-right lg:text-left">{children}</span>
    </td>
  );
}

export default function ManagerKiosks() {
  const { t, isKhmer } = useLanguage();
  const [devices, setDevices] = useState(null);
  const [branches, setBranches] = useState([]);
  const [loadError, setLoadError] = useState(null); // the list itself failed
  const [branchError, setBranchError] = useState(null);
  const [filter, setFilter] = useState({ branch: "", status: "", search: "" });
  const [dialog, setDialog] = useState(null); // { kind, device }
  const [code, setCode] = useState(null); // { label, setupCode, expiresAt }
  const [msg, setMsg] = useState(null); // { ok, text? | error? }
  const [busy, setBusy] = useState(null);

  const load = useCallback(
    () =>
      KioskManagerAPI.list()
        .then((rows) => {
          setDevices(rows);
          setLoadError(null);
        })
        .catch(setLoadError),
    []
  );
  useEffect(() => {
    load();
    BranchesAPI.all()
      .then((r) => setBranches(cinemaChoices(r.branches || [])))
      .catch(setBranchError);
  }, [load]);

  const when = (iso) => new Date(iso).toLocaleString(isKhmer ? "km-KH" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

  const open = (kind, device) => {
    setMsg(null);
    setDialog({ kind, device });
  };

  // The two actions that need only a yes.
  const confirmed = async (device, question, call) => {
    setMsg(null);
    if (!confirm(question)) return;
    setBusy(device.device_id);
    try {
      await call();
    } catch (e) {
      setMsg({ ok: false, error: e });
    }
    await load();
    setBusy(null);
  };
  const unlock = (d) =>
    confirmed(d, t(`Unlock "${d.label}"?`, `ដោះសោ "${d.label}"?`), async () => {
      await KioskManagerAPI.unlock(d.device_id);
      setMsg({ ok: true, text: t("Kiosk unlocked.", "បានដោះសោម៉ាស៊ីន។") });
    });
  const newCode = (d) =>
    confirmed(d, t(`Make a new setup code for "${d.label}"? Any earlier unused code stops working.`, `បង្កើតកូដដំឡើងថ្មីសម្រាប់ "${d.label}"? កូដចាស់ដែលមិនទាន់ប្រើ នឹងលែងដំណើរការ។`), async () => {
      setCode({ label: d.label, ...(await KioskManagerAPI.setupCode(d.device_id)) });
    });

  if (!devices) {
    if (!loadError)
      return (
        <div role="status" aria-label={t("Loading", "កំពុងផ្ទុក")} className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-red-500" />
        </div>
      );
    return (
      <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6 text-center space-y-3">
        <p role="alert" className="text-sm text-red-400">
          {loadError.status === 404
            ? t("Kiosk management is not turned on on this server.", "ការគ្រប់គ្រងម៉ាស៊ីនមិនទាន់បើកនៅលើម៉ាស៊ីនមេនេះទេ។")
            : errorText(loadError, isKhmer)}
        </p>
        <button type="button" onClick={load} className={quiet}>
          {t("Try again", "ព្យាយាមម្តងទៀត")}
        </button>
      </div>
    );
  }

  const shown = filterDevices(devices, filter);
  const set = (key) => (e) => setFilter((f) => ({ ...f, [key]: e.target.value }));

  return (
    <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-xs text-gray-400">{t("Each kiosk prints tickets for one branch only.", "ម៉ាស៊ីននីមួយៗបោះពុម្ពសំបុត្រសម្រាប់សាខាមួយប៉ុណ្ណោះ។")}</p>
        <button type="button" onClick={() => open("register")} className={primary}>
          <Plus className="w-3.5 h-3.5" /> {t("Register kiosk", "ចុះឈ្មោះម៉ាស៊ីន")}
        </button>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <label className="relative block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input className={`${field} !pl-9`} value={filter.search} onChange={set("search")} placeholder={t("Search by name…", "ស្វែងរកតាមឈ្មោះ…")} aria-label={t("Search by name", "ស្វែងរកតាមឈ្មោះ")} />
        </label>
        <select className={field} value={filter.branch} onChange={set("branch")} aria-label={t("Filter by branch", "ត្រងតាមសាខា")}>
          <option value="">{t("All branches", "សាខាទាំងអស់")}</option>
          {branchFilterOptions(devices).map((o) => (
            <option key={o.value} value={o.value}>
              {t(o.name, o.nameKm)}
            </option>
          ))}
          <option value="none">{t("No branch", "គ្មានសាខា")}</option>
        </select>
        <select className={field} value={filter.status} onChange={set("status")} aria-label={t("Filter by status", "ត្រងតាមស្ថានភាព")}>
          <option value="">{t("All statuses", "ស្ថានភាពទាំងអស់")}</option>
          {Object.entries(STATUSES).map(([key, s]) => (
            <option key={key} value={key}>
              {t(s.en, s.km)}
            </option>
          ))}
        </select>
      </div>

      {msg && (
        <p role="status" className={`text-sm ${msg.ok ? "text-green-400" : "text-red-400"}`}>
          {msg.error ? errorText(msg.error, isKhmer) : msg.text}
        </p>
      )}
      {branchError && <p role="alert" className="text-sm text-red-400">{errorText(branchError, isKhmer)}</p>}
      {loadError && <p role="alert" className="text-sm text-red-400">{errorText(loadError, isKhmer)}</p>}

      {!shown.length ? (
        <div className="py-10 text-center text-gray-500">
          <MonitorSmartphone className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">{devices.length ? t("No kiosk matches.", "រកមិនឃើញម៉ាស៊ីនទេ។") : t("No kiosks registered yet.", "មិនទាន់មានម៉ាស៊ីនចុះឈ្មោះទេ។")}</p>
        </div>
      ) : (
        <table className="block w-full text-sm lg:table">
          <thead className="hidden text-xs text-gray-500 lg:table-header-group">
            <tr className="border-b border-gray-800 text-left">
              {[t("Name", "ឈ្មោះ"), t("Branch", "សាខា"), t("Status", "ស្ថានភាព"), t("Connection", "ការតភ្ជាប់"), t("Lock", "សោ"), t("Last seen", "ឃើញចុងក្រោយ"), t("Actions", "សកម្មភាព")].map((h) => (
                <th key={h} className="py-2 pr-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block space-y-3 lg:table-row-group">
            {shown.map((d) => {
              const can = actionsFor(d);
              const status = STATUSES[d.status];
              const branch = deviceBranch(d);
              const off = busy === d.device_id;
              return (
                <tr key={d.device_id} data-device-id={d.device_id} className="block rounded-xl border border-gray-800 bg-gray-950/60 p-3 lg:table-row lg:rounded-none lg:border-0 lg:border-b lg:bg-transparent">
                  <Cell label={t("Name", "ឈ្មោះ")} className="font-semibold">
                    {d.label}
                  </Cell>
                  <Cell label={t("Branch", "សាខា")}>{branch ? t(branch.name, branch.nameKm) : "—"}</Cell>
                  <Cell label={t("Status", "ស្ថានភាព")}>
                    <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${status?.cls || ""}`}>{status ? t(status.en, status.km) : d.status}</span>
                  </Cell>
                  <Cell label={t("Connection", "ការតភ្ជាប់")}>
                    {d.state ? (
                      <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${kioskState(d.state).cls}`} title={t(...kioskState(d.state).hint)}>
                        {t(kioskState(d.state).en, kioskState(d.state).km)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </Cell>
                  <Cell label={t("Lock", "សោ")}>
                    {d.locked ? <span className="text-red-400">{t(`Locked until ${when(d.locked_until)}`, `ជាប់សោរហូតដល់ ${when(d.locked_until)}`)}</span> : <span className="text-gray-500">{t("Not locked", "មិនជាប់សោ")}</span>}
                  </Cell>
                  <Cell label={t("Last seen", "ឃើញចុងក្រោយ")} className="text-gray-400">
                    {d.last_seen_at ? `${when(d.last_seen_at)} · ${age(d.lastContactSeconds, t)}` : t("Never", "មិនទាន់")}
                  </Cell>
                  <td className="block pt-2 lg:table-cell lg:py-3 lg:align-top">
                    <div className="flex flex-wrap gap-1.5">
                      {can.assign && (
                        <button type="button" disabled={off} onClick={() => open("assign", d)} className={quiet}>
                          {d.cinema_id ? t("Change branch", "ប្តូរសាខា") : t("Assign branch", "កំណត់សាខា")}
                        </button>
                      )}
                      {can.code && (
                        <button type="button" disabled={off} onClick={() => newCode(d)} className={quiet}>
                          {t("New code", "កូដថ្មី")}
                        </button>
                      )}
                      {can.lock && (
                        <button type="button" disabled={off} onClick={() => open("lock", d)} className={quiet}>
                          {t("Lock", "ចាក់សោ")}
                        </button>
                      )}
                      {can.unlock && (
                        <button type="button" disabled={off} onClick={() => unlock(d)} className={`${quiet} !text-[#00D9FF]`}>
                          {t("Unlock", "ដោះសោ")}
                        </button>
                      )}
                      {can.revoke && (
                        <button type="button" disabled={off} onClick={() => open("revoke", d)} className={`${quiet} !text-red-400 hover:!bg-red-600 hover:!text-white`}>
                          <X className="inline w-3 h-3" /> {t("Revoke", "ដកសិទ្ធិ")}
                        </button>
                      )}
                      {d.status === "REVOKED" && <span className="text-xs text-gray-500">{t("No actions", "គ្មានសកម្មភាព")}</span>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {dialog && (
        <ActionDialog
          t={t}
          isKhmer={isKhmer}
          dialog={dialog}
          branches={branches}
          onClose={() => setDialog(null)}
          onFailed={load}
          onDone={(text, made) => {
            setDialog(null);
            setMsg({ ok: true, text });
            if (made) setCode(made);
            load();
          }}
        />
      )}
      {code && <CodeDialog t={t} when={when} code={code} onClose={() => setCode(null)} />}
    </section>
  );
}
