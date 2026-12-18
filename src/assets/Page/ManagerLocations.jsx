// Manager → Locations tab: create, edit, switch on/off and delete the cinema
// branches shown on the Locations page and in the homepage "Our Cinema
// Locations" section. Branches are display information (name, address, hours,
// phone, photo, map link); an empty Khmer text falls back to the English one.
import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, Check, X, MapPin, Film, Phone, Clock } from "lucide-react";
import { BranchesAPI, assetUrl } from "../../api/client";
import { ACTION_LABEL, closureError } from "./closureShared";
import { Thumb, Switch, ImageField } from "./ManagerShared";
import { inputCls, useImageField } from "./managerUtils";

const EMPTY = { name: "", nameKm: "", address: "", addressKm: "", phone: "", hours: "", hoursKm: "", mapUrl: "", isActive: true, sortOrder: 0 };

function BranchForm({ t, initial, onCancel, onSaved }) {
  const [f, setF] = useState(() => ({ ...EMPTY, ...(initial || {}) }));
  const img = useImageField(initial?.imageUrl || "", t);
  const [err, setErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const mapOk = !f.mapUrl.trim() || (() => {
    try {
      return new URL(f.mapUrl.trim()).protocol === "https:";
    } catch {
      return false;
    }
  })();

  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    if (!f.name.trim()) return setErr(t("Name is required.", "ត្រូវការឈ្មោះ។"));
    if (!f.address.trim()) return setErr(t("Address is required.", "ត្រូវការអាសយដ្ឋាន។"));
    if (!mapOk) return setErr(t("The map link must start with https://", "តំណផែនទីត្រូវចាប់ផ្តើមដោយ https://"));
    if (!img.ready) return setErr(t("The image URL must load in the preview first.", "URL រូបភាពត្រូវផ្ទុកក្នុងការមើលជាមុនសិន។"));
    setSaving(true);
    try {
      const body = {
        name: f.name.trim(), nameKm: f.nameKm.trim(),
        address: f.address.trim(), addressKm: f.addressKm.trim(),
        phone: f.phone.trim(), hours: f.hours.trim(), hoursKm: f.hoursKm.trim(),
        mapUrl: f.mapUrl.trim(),
        cinemaId: initial?.cinemaId || null, // keep the link to the cinema, if any
        isActive: f.isActive,
        sortOrder: Number(f.sortOrder) || 0,
        imageUrl: await img.resolve(),
      };
      const res = initial?.id ? await BranchesAPI.update(initial.id, body) : await BranchesAPI.create(body);
      onSaved(res.branch, initial?.id ? "updated" : "created");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4" aria-label={t("Branch form", "ទម្រង់សាខា")}>
      <h3 className="font-bold">{initial?.id ? t("Edit branch", "កែសាខា") : t("New branch", "សាខាថ្មី")}</h3>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs text-gray-400">{t("Name", "ឈ្មោះ")} *</span>
            <input className={inputCls} value={f.name} onChange={set("name")} maxLength={120} name="name" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Name in Khmer", "ឈ្មោះជាភាសាខ្មែរ")}</span>
            <input className={inputCls} value={f.nameKm} onChange={set("nameKm")} maxLength={120} name="nameKm" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Address", "អាសយដ្ឋាន")} *</span>
            <textarea className={`${inputCls} min-h-[64px]`} value={f.address} onChange={set("address")} maxLength={300} name="address" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Address in Khmer", "អាសយដ្ឋានជាភាសាខ្មែរ")}</span>
            <textarea className={`${inputCls} min-h-[64px]`} value={f.addressKm} onChange={set("addressKm")} maxLength={300} name="addressKm" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-400">{t("Opening hours", "ម៉ោងបើកដំណើរការ")}</span>
              <input className={inputCls} value={f.hours} onChange={set("hours")} maxLength={100} name="hours" placeholder="09:00 – 23:00" />
            </label>
            <label className="block">
              <span className="text-xs text-gray-400">{t("Opening hours in Khmer", "ម៉ោងបើកជាភាសាខ្មែរ")}</span>
              <input className={inputCls} value={f.hoursKm} onChange={set("hoursKm")} maxLength={100} name="hoursKm" />
            </label>
          </div>
          <p className="text-[11px] text-gray-500 -mt-2">{t("If a Khmer text is empty, the English text is shown to Khmer visitors.", "បើអត្ថបទខ្មែរទទេ អ្នកទស្សនាខ្មែរនឹងឃើញអត្ថបទអង់គ្លេស។")}</p>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="text-xs text-gray-400">{t("Phone", "ទូរស័ព្ទ")}</span>
            <input className={inputCls} value={f.phone} onChange={set("phone")} maxLength={30} name="phone" placeholder="+855 23 000 000" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Map link (https)", "តំណផែនទី (https)")}</span>
            <input className={`${inputCls} ${mapOk ? "" : "border-red-600"}`} value={f.mapUrl} onChange={set("mapUrl")} maxLength={1000} name="mapUrl" placeholder="https://maps.google.com/…" />
            <span className={`text-[11px] ${mapOk ? "text-gray-500" : "text-red-400"}`}>
              {mapOk
                ? t("Optional. If empty, \"Open in Google Maps\" searches by name and address.", "ស្រេចចិត្ត។ បើទទេ \"ផែនទី និងទិសដៅ\" ស្វែងរកតាមឈ្មោះ និងអាសយដ្ឋាន។")
                : t("Only https:// links are allowed.", "អនុញ្ញាតតែតំណ https:// ប៉ុណ្ណោះ។")}
            </span>
          </label>

          <ImageField t={t} img={img} label={t("Photo (optional)", "រូបថត (ស្រេចចិត្ត)")} hint={t("Without a photo the card shows a film icon.", "បើគ្មានរូបថត កាតបង្ហាញរូបភាពយន្ត។")} />

          <div className="flex flex-wrap items-center gap-6">
            <label className="block w-28">
              <span className="text-xs text-gray-400">{t("Sort order", "លំដាប់")}</span>
              <input type="number" min={0} max={9999} className={inputCls} value={f.sortOrder} onChange={set("sortOrder")} name="sort" />
            </label>
            <div className="flex items-center gap-2 pt-4">
              <Switch on={f.isActive} onChange={(v) => setF((x) => ({ ...x, isActive: v }))} label={t("Active", "សកម្ម")} />
              <span className="text-sm">{f.isActive ? t("Shown", "បង្ហាញ") : t("Hidden", "លាក់")}</span>
            </div>
          </div>
        </div>
      </div>

      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="flex items-center gap-1.5 text-xs font-semibold bg-gray-800 text-gray-300 hover:text-white px-4 py-2 rounded-lg">
          <X className="w-3.5 h-3.5" /> {t("Cancel", "បោះបង់")}
        </button>
        <button type="submit" disabled={saving || !img.ready} className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          {t("Save branch", "រក្សាទុកសាខា")}
        </button>
      </div>
    </form>
  );
}

// ---- branch closure requests -------------------------------------------------
// A branch status changes only when a SUPERADMIN approves a request (backend routes/branchClosure.js).
const REASON_MIN = 10;
const REASON_MAX = 500;
const STATUS_BADGE = {
  ACTIVE: { cls: "bg-green-500/15 text-green-400", en: "Open", km: "បើក" },
  TEMPORARILY_CLOSED: { cls: "bg-amber-500/15 text-amber-400", en: "Temporarily closed", km: "បិទបណ្ដោះអាសន្ន" },
  INACTIVE: { cls: "bg-gray-700/50 text-gray-400", en: "Inactive", km: "មិនសកម្ម" },
};
// The one request a status allows. Anything else would only get 409 BRANCH_STATE.
const NEXT_ACTION = {
  ACTIVE: { action: "CLOSE_TEMP", en: "Request temporary closure", km: "ស្នើសុំបិទបណ្ដោះអាសន្ន" },
  TEMPORARILY_CLOSED: { action: "REOPEN", en: "Request reopening", km: "ស្នើសុំបើកឡើងវិញ" },
};
function StatusBadge({ status, t }) {
  const b = STATUS_BADGE[status] || STATUS_BADGE.INACTIVE;
  return <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${b.cls}`}>{t(b.en, b.km)}</span>;
}

// Reason box + send, for one branch. Asks for confirmation first.
function ClosureRequestBox({ t, branch, onSent, onError, onCancel }) {
  const step = NEXT_ACTION[branch.status];
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const len = reason.trim().length;
  const valid = len >= REASON_MIN && len <= REASON_MAX;

  const send = async () => {
    if (!valid) return;
    const ok = confirm(
      t(
        `Send this request for "${branch.name}"?\n\nA SUPERADMIN must approve it before anything changes. Existing showtimes and bookings are not affected.`,
        `ផ្ញើសំណើនេះសម្រាប់ "${branch.name}"?\n\nត្រូវការ SUPERADMIN យល់ព្រមមុននឹងមានការផ្លាស់ប្តូរ។ ការបញ្ចាំង និងការកក់ដែលមានស្រាប់មិនត្រូវបានប៉ះពាល់ទេ។`
      )
    );
    if (!ok) return;
    setSending(true);
    try {
      await BranchesAPI.requestClosure(branch.id, { action: step.action, reason: reason.trim() });
      onSent();
    } catch (e) {
      onError(e);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full basis-full space-y-2 border-t border-gray-800 pt-3">
      <label className="block">
        <span className="text-xs text-gray-400">{t("Reason (sent to the SUPERADMIN)", "មូលហេតុ (ផ្ញើទៅ SUPERADMIN)")}</span>
        <textarea className={`${inputCls} min-h-[72px]`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={REASON_MAX} name="closureReason" />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`text-[11px] ${valid || !len ? "text-gray-500" : "text-red-400"}`}>
          {len}/{REASON_MAX} · {t(`at least ${REASON_MIN} characters`, `យ៉ាងតិច ${REASON_MIN} តួអក្សរ`)}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="text-xs font-semibold bg-gray-800 text-gray-300 hover:text-white px-3 py-1.5 rounded-lg">
            {t("Cancel", "បោះបង់")}
          </button>
          <button type="button" disabled={!valid || sending} onClick={send} className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-3 py-1.5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed">
            {sending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {t("Send request", "ផ្ញើសំណើ")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ManagerLocations({ t }) {
  const [branches, setBranches] = useState(null);
  const [editing, setEditing] = useState(null); // null | {} (new) | branch
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);
  const [requests, setRequests] = useState([]);
  const [asking, setAsking] = useState(null); // branch id whose reason box is open

  // 403 here is normal (the role is checked in the database, a stale token can differ); 503 means not migrated.
  const loadRequests = useCallback(
    () => BranchesAPI.closureRequests().then((r) => setRequests(r.requests || [])).catch(() => setRequests([])),
    []
  );
  const reloadAll = () => Promise.all([load(), loadRequests()]);
  const failClosure = async (e) => {
    setMsg({ ok: false, text: closureError(e, t) });
    if (e.status === 409) await reloadAll();
  };
  const pendingFor = (id) => requests.find((r) => r.branchId === id && r.status === "PENDING");

  const load = useCallback(
    () =>
      BranchesAPI.all()
        .then((r) => setBranches(r.branches))
        .catch((e) => {
          setBranches([]);
          setMsg({ ok: false, text: e.message });
        }),
    []
  );
  useEffect(() => {
    load();
    loadRequests();
  }, [load, loadRequests]);

  const toggle = async (b) => {
    setBusy(b.id);
    setMsg(null);
    try {
      await BranchesAPI.update(b.id, { ...b, isActive: !b.isActive });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (b) => {
    if (!confirm(t(`Delete the branch "${b.name}"? This can't be undone.`, `លុបសាខា "${b.name}"? មិនអាចត្រឡប់វិញបានទេ។`))) return;
    setBusy(b.id);
    setMsg(null);
    try {
      await BranchesAPI.remove(b.id);
      await load();
      setMsg({ ok: true, text: t("Branch deleted.", "បានលុបសាខា។") });
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {editing && (
        <BranchForm
          t={t}
          initial={editing.id ? editing : null}
          onCancel={() => setEditing(null)}
          onSaved={async (_b, how) => {
            setEditing(null);
            await load();
            setMsg({ ok: true, text: how === "created" ? t("Branch created.", "បានបង្កើតសាខា។") : t("Branch updated.", "បានកែសាខា។") });
          }}
        />
      )}

      <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold">{t("Cinema branches", "សាខារោងភាពយន្ត")}</h3>
            <p className="text-xs text-gray-400 mt-1">
              {t(
                "Shown on the Locations page and on the homepage while they are switched on, in sort order.",
                "បង្ហាញលើទំព័រសាខា និងទំព័រដើម ពេលវាបើក តាមលំដាប់។"
              )}
            </p>
          </div>
          {!editing && (
            <button type="button" onClick={() => { setMsg(null); setEditing({}); }} className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg">
              <Plus className="w-3.5 h-3.5" /> {t("Add branch", "បន្ថែមសាខា")}
            </button>
          )}
        </div>

        {msg && <p role="status" className={`text-xs mb-3 ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</p>}

        {!branches ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-red-500" />
          </div>
        ) : branches.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <MapPin className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">{t("No branches yet. The Locations page is empty.", "មិនទាន់មានសាខា។ ទំព័រសាខាទទេ។")}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {branches.map((b) => {
              // A server without branches.status sends none: read it as ACTIVE, once, and use only this below.
              const status = b.status || "ACTIVE";
              return (
              <li key={b.id} data-branch-id={b.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 bg-gray-950/60 border border-gray-800 rounded-xl p-2">
                <Thumb src={assetUrl(b.imageUrl)} className="w-24 sm:w-36 aspect-[16/9]" fallback={<Film className="w-6 h-6 text-red-500/50" />} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{b.name}</p>
                  <p className="text-xs text-gray-400 truncate flex items-center gap-1"><MapPin className="w-3 h-3 flex-none" /> {b.address}</p>
                  <p className="text-[11px] text-gray-500 mt-1 flex flex-wrap items-center gap-x-3">
                    {b.hours && <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {b.hours}</span>}
                    {b.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {b.phone}</span>}
                    <span>{t("order", "លំដាប់")} {b.sortOrder}</span>
                    {!b.isActive && <span className="text-gray-400 font-semibold uppercase">{t("Hidden", "លាក់")}</span>}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2">
                    <StatusBadge status={status} t={t} />
                    {pendingFor(b.id) && (
                      <span className="text-[11px] text-amber-400">
                        {t(`Waiting for approval: ${t(ACTION_LABEL[pendingFor(b.id).action].en, ACTION_LABEL[pendingFor(b.id).action].km)}`, `រង់ចាំការយល់ព្រម៖ ${ACTION_LABEL[pendingFor(b.id).action].km}`)}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 w-full sm:w-auto sm:ml-auto border-t border-gray-800 pt-2 sm:border-0 sm:pt-0">
                  {NEXT_ACTION[status] && !pendingFor(b.id) && asking !== b.id && (
                    <button type="button" onClick={() => { setMsg(null); setAsking(b.id); }} className="text-xs font-semibold bg-amber-600/20 text-amber-300 hover:bg-amber-600/30 px-3 py-2 rounded-lg">
                      {t(NEXT_ACTION[status].en, NEXT_ACTION[status].km)}
                    </button>
                  )}
                  <Switch on={b.isActive} disabled={busy === b.id} onChange={() => toggle(b)} label={t(`Active: ${b.name}`, `សកម្ម៖ ${b.name}`)} />
                  <button type="button" onClick={() => { setMsg(null); setEditing(b); }} aria-label={t(`Edit ${b.name}`, `កែ ${b.name}`)} className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" disabled={busy === b.id} onClick={() => remove(b)} aria-label={t(`Delete ${b.name}`, `លុប ${b.name}`)} className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white hover:bg-red-600 disabled:opacity-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {asking === b.id && NEXT_ACTION[status] && (
                  <ClosureRequestBox
                    t={t}
                    branch={{ ...b, status }}
                    onCancel={() => setAsking(null)}
                    onError={failClosure}
                    onSent={async () => {
                      setAsking(null);
                      await reloadAll();
                      setMsg({ ok: true, text: t("Request sent. A SUPERADMIN must approve it.", "បានផ្ញើសំណើ។ ត្រូវការ SUPERADMIN យល់ព្រម។") });
                    }}
                  />
                )}
              </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
