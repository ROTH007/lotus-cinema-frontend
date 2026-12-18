// SUPERADMIN only: which cinema each MANAGER is limited to. "All cinemas" makes a head manager.
// Assigning is the one write a SUPERADMIN has; the server (PUT /api/users/:id/cinema) checks the role again
// and accepts only a MANAGER and an existing cinema.
import React, { useCallback, useEffect, useState } from "react";
import { Loader2, UserCog } from "lucide-react";
import { UsersAPI } from "../../api/client";
import { closureError, cinemaOptions } from "./closureShared";
import { inputCls } from "./managerUtils";

const ALL = ""; // the select value for "no cinema" (head manager)

export default function ManagerAccess({ t, branches }) {
  const [managers, setManagers] = useState(null);
  const [draft, setDraft] = useState({}); // user id -> select value
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await UsersAPI.managers();
      setManagers(r.managers || []);
      setDraft({});
    } catch (e) {
      setManagers([]);
      setMsg({ ok: false, text: closureError(e, t) });
    }
  }, [t]);
  useEffect(() => {
    load();
  }, [load]);

  const options = cinemaOptions(branches);
  const labelOf = (id) => options.find((o) => o.id === id)?.label || `#${id}`;
  const valueOf = (m) => (m.id in draft ? draft[m.id] : m.cinemaId == null ? ALL : String(m.cinemaId));
  const changed = (m) => valueOf(m) !== (m.cinemaId == null ? ALL : String(m.cinemaId));

  const save = async (m) => {
    const value = valueOf(m);
    const cinemaId = value === ALL ? null : Number(value);
    const ok = confirm(
      cinemaId === null
        ? t(`Make ${m.username} a head manager? They will see every cinema.`, `ធ្វើឱ្យ ${m.username} ជាអ្នកគ្រប់គ្រងទូទៅ? គាត់នឹងឃើញគ្រប់រោងភាពយន្ត។`)
        : t(
            `Limit ${m.username} to ${labelOf(cinemaId)}? They will see and change only that cinema from their next request.`,
            `កំណត់ ${m.username} ឱ្យគ្រប់គ្រងតែ ${labelOf(cinemaId)}? គាត់នឹងឃើញ និងកែបានតែរោងភាពយន្តនោះ ចាប់ពីសំណើបន្ទាប់។`
          )
    );
    if (!ok) return;
    setBusy(m.id);
    setMsg(null);
    try {
      await UsersAPI.setCinema(m.id, cinemaId);
      await load();
      setMsg({ ok: true, text: cinemaId === null ? t(`${m.username} is now a head manager.`, `${m.username} ឥឡូវជាអ្នកគ្រប់គ្រងទូទៅ។`) : t(`${m.username} is limited to ${labelOf(cinemaId)}.`, `${m.username} ត្រូវបានកំណត់ទៅ ${labelOf(cinemaId)}។`) });
    } catch (e) {
      setMsg({ ok: false, text: closureError(e, t) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5" aria-label={t("Manager access", "សិទ្ធិអ្នកគ្រប់គ្រង")}>
      <h3 className="font-bold flex items-center gap-2"><UserCog className="w-4 h-4 text-gray-400" /> {t("Manager access", "សិទ្ធិអ្នកគ្រប់គ្រង")}</h3>
      <p className="text-xs text-gray-400 mt-1">
        {t(
          "A manager limited to one cinema sees and changes only that cinema. “All cinemas” makes a head manager.",
          "អ្នកគ្រប់គ្រងដែលត្រូវកំណត់ទៅរោងភាពយន្តមួយ ឃើញ និងកែបានតែរោងនោះ។ “គ្រប់រោង” ធ្វើឱ្យជាអ្នកគ្រប់គ្រងទូទៅ។"
        )}
      </p>
      {msg && <p role="status" className={`text-xs mt-3 ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</p>}
      {!managers ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-red-500" /></div>
      ) : managers.length === 0 ? (
        <p className="text-xs text-gray-500 mt-3">{t("No managers.", "គ្មានអ្នកគ្រប់គ្រង។")}</p>
      ) : (
        <ul className="space-y-2 mt-3">
          {managers.map((m) => (
            <li key={m.id} data-manager-id={m.id} className="flex flex-wrap items-center gap-3 border border-gray-800 rounded-xl p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{m.username}{m.fullName ? <span className="text-gray-500 font-normal"> · {m.fullName}</span> : null}</p>
                <p className="text-[11px] text-gray-500">
                  {m.cinemaId == null ? t("Head manager: sees every cinema", "អ្នកគ្រប់គ្រងទូទៅ៖ ឃើញគ្រប់រោង") : t(`Limited to ${labelOf(m.cinemaId)}`, `កំណត់ទៅ ${labelOf(m.cinemaId)}`)}
                </p>
              </div>
              <select
                className={`${inputCls} w-auto min-w-[200px]`}
                aria-label={t(`Cinema for ${m.username}`, `រោងភាពយន្តសម្រាប់ ${m.username}`)}
                value={valueOf(m)}
                disabled={busy === m.id}
                onChange={(e) => setDraft((d) => ({ ...d, [m.id]: e.target.value }))}
              >
                <option value={ALL}>{t("All cinemas (head manager)", "គ្រប់រោង (អ្នកគ្រប់គ្រងទូទៅ)")}</option>
                {options.map((o) => <option key={o.id} value={String(o.id)}>{o.label}</option>)}
                {m.cinemaId != null && !options.some((o) => o.id === m.cinemaId) && <option value={String(m.cinemaId)}>#{m.cinemaId}</option>}
              </select>
              <button type="button" disabled={!changed(m) || busy === m.id} onClick={() => save(m)} className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-3 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed">
                {busy === m.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {t("Save", "រក្សាទុក")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
