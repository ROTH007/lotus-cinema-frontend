// Manager → Popup tab. Create, edit, switch on/off and delete the homepage
// promo popups. The homepage shows ONE: the first active popup whose dates
// include today (lowest sort order, then newest).
// Images: upload (JPG/PNG/WebP, max 1 MB, stored in the database) or an
// https URL that must load in the preview before it can be saved.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, Check, X, Upload, Link2, ImageOff, Megaphone } from "lucide-react";
import { PopupsAPI, assetUrl } from "../../api/client";

const MAX_BYTES = 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const EMPTY = { title: "", imageUrl: "", linkUrl: "", isActive: true, startAt: "", endAt: "", sortOrder: 0 };

function statusOf(p, today) {
  if (!p.isActive) return "off";
  if (p.startAt && p.startAt > today) return "scheduled";
  if (p.endAt && p.endAt < today) return "ended";
  return "active";
}

const STATUS = {
  active: { en: "Active", km: "សកម្ម", cls: "bg-green-500/15 text-green-400 border-green-500/30" },
  scheduled: { en: "Scheduled", km: "បានកំណត់ពេល", cls: "bg-blue-500/15 text-blue-300 border-blue-500/30" },
  ended: { en: "Ended", km: "បានបញ្ចប់", cls: "bg-gray-700/40 text-gray-400 border-gray-600/40" },
  off: { en: "Off", km: "បិទ", cls: "bg-gray-800 text-gray-500 border-gray-700" },
};

function Thumb({ src, className = "" }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`relative overflow-hidden rounded-lg bg-gray-800 flex-none ${className}`}>
      {src && !broken ? (
        <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <ImageOff className="w-5 h-5 text-gray-600" />
        </div>
      )}
    </div>
  );
}

function Switch({ on, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative w-10 h-6 rounded-full transition flex-none disabled:opacity-50 ${on ? "bg-red-600" : "bg-gray-700"}`}
    >
      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${on ? "left-5" : "left-1"}`} />
    </button>
  );
}

const input =
  "w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-600";

/* ======================= Form ======================= */

function PopupForm({ t, initial, onCancel, onSaved }) {
  const [f, setF] = useState(() => ({ ...EMPTY, ...initial, linkUrl: initial?.linkUrl || "", startAt: initial?.startAt || "", endAt: initial?.endAt || "" }));
  const ownImage = (url) => /^\/api\/popups\/image\/\d+$/.test(url || "");
  const [mode, setMode] = useState(initial && !ownImage(initial.imageUrl) ? "url" : "upload");
  const [file, setFile] = useState(null); // chosen, not yet uploaded
  const [filePreview, setFilePreview] = useState(null);
  const [urlInput, setUrlInput] = useState(initial && !ownImage(initial.imageUrl) ? initial.imageUrl : "");
  const [urlState, setUrlState] = useState(initial && !ownImage(initial.imageUrl) ? "ok" : "idle"); // idle|loading|ok|bad
  const [err, setErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  // free the local preview URL
  useEffect(() => () => filePreview && URL.revokeObjectURL(filePreview), [filePreview]);

  const pickFile = (e) => {
    const fl = e.target.files?.[0];
    e.target.value = "";
    if (!fl) return;
    if (!TYPES.includes(fl.type)) return setErr(t("Only JPG, PNG or WebP images are allowed.", "អនុញ្ញាតតែរូបភាព JPG, PNG ឬ WebP ប៉ុណ្ណោះ។"));
    if (fl.size > MAX_BYTES) return setErr(t("Image must be 1 MB or smaller.", "រូបភាពត្រូវមានទំហំមិនលើស 1 MB។"));
    setErr(null);
    setFile(fl);
    setFilePreview(URL.createObjectURL(fl));
  };

  const urlIsHttps = (() => {
    try {
      return new URL(urlInput.trim()).protocol === "https:";
    } catch {
      return false;
    }
  })();

  // image the preview shows, and whether Save is allowed for the image part
  const keptOwn = mode === "upload" && !file && ownImage(f.imageUrl) ? f.imageUrl : null;
  const previewSrc = mode === "upload" ? filePreview || assetUrl(keptOwn) : urlIsHttps ? urlInput.trim() : null;
  const imageReady = mode === "upload" ? !!(file || keptOwn) : urlIsHttps && urlState === "ok";

  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    if (!f.title.trim()) return setErr(t("Title is required.", "ត្រូវការចំណងជើង។"));
    if (!imageReady) return setErr(t("Add an image first.", "សូមបន្ថែមរូបភាពជាមុន។"));
    if (f.startAt && f.endAt && f.endAt < f.startAt) return setErr(t("End date is before the start date.", "ថ្ងៃបញ្ចប់មុនថ្ងៃចាប់ផ្តើម។"));
    setSaving(true);
    try {
      let imageUrl = mode === "url" ? urlInput.trim() : keptOwn;
      if (mode === "upload" && file) imageUrl = (await PopupsAPI.uploadImage(file)).imageUrl;
      const body = {
        title: f.title.trim(),
        imageUrl,
        linkUrl: f.linkUrl.trim(),
        isActive: f.isActive,
        startAt: f.startAt || null,
        endAt: f.endAt || null,
        sortOrder: Number(f.sortOrder) || 0,
      };
      const res = initial?.id ? await PopupsAPI.update(initial.id, body) : await PopupsAPI.create(body);
      onSaved(res.popup, initial?.id ? "updated" : "created");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  };

  const tabBtn = (key, Icon, en, km) => (
    <button
      type="button"
      onClick={() => {
        setMode(key);
        setErr(null);
      }}
      aria-pressed={mode === key}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
        mode === key ? "bg-red-600 text-white" : "bg-gray-800 text-gray-300 hover:text-white"
      }`}
    >
      <Icon className="w-3.5 h-3.5" /> {t(en, km)}
    </button>
  );

  return (
    <form onSubmit={save} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4" aria-label={t("Popup form", "ទម្រង់ផុបអាប់")}>
      <h3 className="font-bold">{initial?.id ? t("Edit popup", "កែផុបអាប់") : t("New popup", "ផុបអាប់ថ្មី")}</h3>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs text-gray-400">{t("Title", "ចំណងជើង")} *</span>
            <input className={input} value={f.title} onChange={set("title")} maxLength={120} name="title" />
          </label>

          <div>
            <span className="text-xs text-gray-400">{t("Image", "រូបភាព")} *</span>
            <div className="flex gap-2 mt-1 mb-2">
              {tabBtn("upload", Upload, "Upload", "ផ្ទុកឡើង")}
              {tabBtn("url", Link2, "Image URL", "តំណរូបភាព")}
            </div>
            {mode === "upload" ? (
              <div className="flex items-center gap-3">
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="hidden" name="image-file" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-xs font-semibold bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 rounded-lg"
                >
                  {file || keptOwn ? t("Choose another image", "ជ្រើសរូបផ្សេង") : t("Choose image", "ជ្រើសរូបភាព")}
                </button>
                <span className="text-[11px] text-gray-500 truncate">
                  {file ? `${file.name} · ${Math.ceil(file.size / 1024)} KB` : t("JPG, PNG or WebP · max 1 MB", "JPG, PNG ឬ WebP · អតិបរមា 1 MB")}
                </span>
              </div>
            ) : (
              <>
                <input
                  className={input}
                  name="image-url"
                  placeholder="https://…"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    setUrlState(e.target.value.trim() ? "loading" : "idle");
                  }}
                />
                <p className={`text-[11px] mt-1 ${urlInput && !urlIsHttps ? "text-red-400" : urlState === "bad" ? "text-red-400" : urlState === "ok" ? "text-green-400" : "text-gray-500"}`}>
                  {urlInput && !urlIsHttps
                    ? t("Only https:// links are allowed.", "អនុញ្ញាតតែតំណ https:// ប៉ុណ្ណោះ។")
                    : urlState === "bad"
                    ? t("This image could not be loaded.", "មិនអាចផ្ទុករូបភាពនេះបានទេ។")
                    : urlState === "ok"
                    ? t("Image loaded.", "បានផ្ទុករូបភាព។")
                    : urlState === "loading"
                    ? t("Checking image…", "កំពុងពិនិត្យរូបភាព…")
                    : t("The image must load in the preview before you can save.", "រូបភាពត្រូវផ្ទុកក្នុងការមើលជាមុន ទើបអាចរក្សាទុកបាន។")}
                </p>
              </>
            )}
          </div>

          <label className="block">
            <span className="text-xs text-gray-400">{t("Link (optional)", "តំណ (ស្រេចចិត្ត)")}</span>
            <input className={input} value={f.linkUrl} onChange={set("linkUrl")} name="link" placeholder="/Detail/7  or  https://…" />
            <span className="text-[11px] text-gray-500">
              {t("A site page like /Detail/7 opens in the same tab; an https:// link opens in a new tab.", "ទំព័រក្នុងគេហទំព័រ ដូចជា /Detail/7 បើកក្នុងផ្ទាំងដដែល; តំណ https:// បើកក្នុងផ្ទាំងថ្មី។")}
            </span>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-400">{t("Start date", "ថ្ងៃចាប់ផ្តើម")}</span>
              <input type="date" className={`${input} [color-scheme:dark]`} value={f.startAt} onChange={set("startAt")} name="start" />
            </label>
            <label className="block">
              <span className="text-xs text-gray-400">{t("End date", "ថ្ងៃបញ្ចប់")}</span>
              <input type="date" className={`${input} [color-scheme:dark]`} value={f.endAt} onChange={set("endAt")} name="end" min={f.startAt || undefined} />
            </label>
          </div>
          <p className="text-[11px] text-gray-500 -mt-2">{t("Leave empty for no limit. Dates are whole days, Cambodia time.", "ទុកទទេ បើគ្មានកំណត់។ ថ្ងៃគិតពេញមួយថ្ងៃ ម៉ោងកម្ពុជា។")}</p>

          <div className="flex items-center gap-6">
            <label className="block w-28">
              <span className="text-xs text-gray-400">{t("Sort order", "លំដាប់")}</span>
              <input type="number" min={0} max={9999} className={input} value={f.sortOrder} onChange={set("sortOrder")} name="sort" />
            </label>
            <div className="flex items-center gap-2 pt-4">
              <Switch on={f.isActive} onChange={(v) => setF((x) => ({ ...x, isActive: v }))} label={t("Active", "សកម្ម")} />
              <span className="text-sm">{f.isActive ? t("Active", "សកម្ម") : t("Off", "បិទ")}</span>
            </div>
          </div>
        </div>

        {/* preview */}
        <div>
          <span className="text-xs text-gray-400">{t("Preview", "មើលជាមុន")}</span>
          <div className="mt-1 rounded-xl border border-gray-800 bg-[#0D0D0D] min-h-[180px] flex items-center justify-center overflow-hidden">
            {previewSrc ? (
              <img
                key={previewSrc}
                src={previewSrc}
                alt={t("Popup preview", "ការមើលផុបអាប់ជាមុន")}
                className="max-h-[320px] w-full object-contain"
                onLoad={() => mode === "url" && setUrlState("ok")}
                onError={() => mode === "url" && setUrlState("bad")}
              />
            ) : (
              <ImageOff className="w-8 h-8 text-gray-700" />
            )}
          </div>
        </div>
      </div>

      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="flex items-center gap-1.5 text-xs font-semibold bg-gray-800 text-gray-300 hover:text-white px-4 py-2 rounded-lg">
          <X className="w-3.5 h-3.5" /> {t("Cancel", "បោះបង់")}
        </button>
        <button
          type="submit"
          disabled={saving || !imageReady}
          className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          {t("Save popup", "រក្សាទុកផុបអាប់")}
        </button>
      </div>
    </form>
  );
}

/* ======================= Tab ======================= */

export default function ManagerPopups({ t }) {
  const [popups, setPopups] = useState(null);
  const [today, setToday] = useState("");
  const [editing, setEditing] = useState(null); // null | {} (new) | popup
  const [busy, setBusy] = useState(null); // popup id being toggled/deleted
  const [msg, setMsg] = useState(null);

  const load = useCallback(
    () =>
      PopupsAPI.list()
      .then((r) => {
        setPopups(r.popups);
        setToday(r.today);
      })
      .catch((e) => {
        setPopups([]);
        setMsg({ ok: false, text: e.message });
      }),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (p) => {
    setBusy(p.id);
    setMsg(null);
    try {
      await PopupsAPI.update(p.id, { ...p, isActive: !p.isActive });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (p) => {
    if (!confirm(t(`Delete the popup "${p.title}"? This can't be undone.`, `លុបផុបអាប់ "${p.title}"? មិនអាចត្រឡប់វិញបានទេ។`))) return;
    setBusy(p.id);
    setMsg(null);
    try {
      await PopupsAPI.remove(p.id);
      await load();
      setMsg({ ok: true, text: t("Popup deleted.", "បានលុបផុបអាប់។") });
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(null);
    }
  };

  // the one the homepage shows now (list is already in homepage order)
  const liveId = (popups || []).find((p) => statusOf(p, today) === "active")?.id;

  return (
    <div className="space-y-6">
      {editing && (
        <PopupForm
          t={t}
          initial={editing.id ? editing : null}
          onCancel={() => setEditing(null)}
          onSaved={async (_p, how) => {
            setEditing(null);
            await load();
            setMsg({ ok: true, text: how === "created" ? t("Popup created.", "បានបង្កើតផុបអាប់។") : t("Popup updated.", "បានកែផុបអាប់។") });
          }}
        />
      )}

      <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold">{t("Homepage popup", "ផុបអាប់ទំព័រដើម")}</h3>
            <p className="text-xs text-gray-400 mt-1">
              {t(
                "Shown 3 seconds after the homepage opens, once per visit. Only one shows: the first active popup whose dates include today.",
                "បង្ហាញ 3 វិនាទីបន្ទាប់ពីបើកទំព័រដើម ម្តងក្នុងមួយដង។ បង្ហាញតែមួយ៖ ផុបអាប់សកម្មដំបូងដែលកាលបរិច្ឆេទរួមបញ្ចូលថ្ងៃនេះ។"
              )}
            </p>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setMsg(null);
                setEditing({});
              }}
              className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> {t("Add popup", "បន្ថែមផុបអាប់")}
            </button>
          )}
        </div>

        {msg && <p role="status" className={`text-xs mb-3 ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</p>}

        {!popups ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-red-500" />
          </div>
        ) : popups.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <Megaphone className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">{t("No popups yet. The homepage shows no popup.", "មិនទាន់មានផុបអាប់។ ទំព័រដើមមិនបង្ហាញផុបអាប់ទេ។")}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {popups.map((p) => {
              const st = STATUS[statusOf(p, today)];
              return (
                <li key={p.id} data-popup-id={p.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 bg-gray-950/60 border border-gray-800 rounded-xl p-2">
                  <Thumb src={assetUrl(p.imageUrl)} className="w-24 sm:w-36 aspect-[16/9]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{p.title}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className={`text-[10px] font-semibold uppercase tracking-wide border rounded-full px-2 py-0.5 ${st.cls}`}>{t(st.en, st.km)}</span>
                      {p.id === liveId && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide rounded-full px-2 py-0.5 bg-red-600 text-white">
                          {t("On homepage now", "កំពុងបង្ហាញ")}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {(p.startAt || t("any start", "គ្មានថ្ងៃចាប់ផ្តើម")) + " → " + (p.endAt || t("no end", "គ្មានថ្ងៃបញ្ចប់"))} · {t("order", "លំដាប់")} {p.sortOrder}
                      {p.linkUrl && <> · {p.linkUrl}</>}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2 w-full sm:w-auto sm:ml-auto border-t border-gray-800 pt-2 sm:border-0 sm:pt-0">
                    <Switch on={p.isActive} disabled={busy === p.id} onChange={() => toggle(p)} label={t(`Active: ${p.title}`, `សកម្ម៖ ${p.title}`)} />
                    <button
                      type="button"
                      onClick={() => {
                        setMsg(null);
                        setEditing(p);
                      }}
                      aria-label={t(`Edit ${p.title}`, `កែ ${p.title}`)}
                      className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busy === p.id}
                      onClick={() => remove(p)}
                      aria-label={t(`Delete ${p.title}`, `លុប ${p.title}`)}
                      className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white hover:bg-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
