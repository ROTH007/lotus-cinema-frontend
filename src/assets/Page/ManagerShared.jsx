// Components shared by the Manager → Offers and → Locations editors:
// thumbnail, on/off switch, status badge and the optional image field
// (upload to POST /api/images, or an https URL that must load in the preview).
// The state behind the image field and other helpers live in managerUtils.js.
import React, { useRef, useState } from "react";
import { Upload, Link2, ImageOff, X } from "lucide-react";
import { inputCls, STATUS } from "./managerUtils";

export function Thumb({ src, className = "", fallback = null }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`relative overflow-hidden rounded-lg bg-gray-800 flex-none ${className}`}>
      {src && !broken ? (
        <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">{fallback || <ImageOff className="w-5 h-5 text-gray-600" />}</div>
      )}
    </div>
  );
}

export function Switch({ on, onChange, label, disabled }) {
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

export function StatusBadge({ t, status }) {
  const st = STATUS[status];
  return <span className={`text-[10px] font-semibold uppercase tracking-wide border rounded-full px-2 py-0.5 ${st.cls}`}>{t(st.en, st.km)}</span>;
}

export function ImageField({ t, img, label, hint }) {
  const fileRef = useRef(null);
  const modeBtn = (key, Icon, en, km) => (
    <button
      type="button"
      onClick={() => {
        img.setMode(key);
        img.setErr(null);
      }}
      aria-pressed={img.mode === key}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
        img.mode === key ? "bg-red-600 text-white" : "bg-gray-800 text-gray-300 hover:text-white"
      }`}
    >
      <Icon className="w-3.5 h-3.5" /> {t(en, km)}
    </button>
  );

  return (
    <div>
      <span className="text-xs text-gray-400">{label}</span>
      <div className="flex gap-2 mt-1 mb-2">
        {modeBtn("upload", Upload, "Upload", "ផ្ទុកឡើង")}
        {modeBtn("url", Link2, "Image URL", "តំណរូបភាព")}
      </div>

      {img.mode === "upload" ? (
        <div className="flex items-center gap-3">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={img.pickFile} className="hidden" name="image-file" />
          <button type="button" onClick={() => fileRef.current?.click()} className="text-xs font-semibold bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 rounded-lg">
            {img.hasImage ? t("Choose another image", "ជ្រើសរូបផ្សេង") : t("Choose image", "ជ្រើសរូបភាព")}
          </button>
          <span className="text-[11px] text-gray-500 truncate">
            {img.file ? `${img.file.name} · ${Math.ceil(img.file.size / 1024)} KB` : t("JPG, PNG or WebP · max 1 MB", "JPG, PNG ឬ WebP · អតិបរមា 1 MB")}
          </span>
        </div>
      ) : (
        <>
          <input
            className={inputCls}
            name="image-url"
            placeholder="https://…"
            value={img.urlInput}
            onChange={(e) => {
              img.setUrlInput(e.target.value);
              img.setUrlState(e.target.value.trim() ? "loading" : "idle");
            }}
          />
          <p className={`text-[11px] mt-1 ${img.urlInput && !img.urlIsHttps ? "text-red-400" : img.urlState === "bad" ? "text-red-400" : img.urlState === "ok" ? "text-green-400" : "text-gray-500"}`}>
            {img.urlInput && !img.urlIsHttps
              ? t("Only https:// links are allowed.", "អនុញ្ញាតតែតំណ https:// ប៉ុណ្ណោះ។")
              : img.urlState === "bad"
              ? t("This image could not be loaded.", "មិនអាចផ្ទុករូបភាពនេះបានទេ។")
              : img.urlState === "ok"
              ? t("Image loaded.", "បានផ្ទុករូបភាព។")
              : img.urlState === "loading"
              ? t("Checking image…", "កំពុងពិនិត្យរូបភាព…")
              : t("A typed URL must load in the preview before you can save.", "URL ដែលបានវាយ ត្រូវផ្ទុកក្នុងការមើលជាមុន ទើបអាចរក្សាទុកបាន។")}
          </p>
        </>
      )}
      {hint && <p className="text-[11px] text-gray-500 mt-1">{hint}</p>}
      {img.err && <p role="alert" className="text-xs text-red-400 mt-1">{img.err}</p>}

      <div className="mt-2 flex items-start gap-2">
        <div className="rounded-xl border border-gray-800 bg-[#0D0D0D] h-28 w-48 flex items-center justify-center overflow-hidden flex-none">
          {img.previewSrc ? (
            <img
              key={img.previewSrc}
              src={img.previewSrc}
              alt={t("Image preview", "ការមើលរូបភាពជាមុន")}
              className="max-h-full max-w-full object-contain"
              onLoad={() => img.mode === "url" && img.setUrlState("ok")}
              onError={() => img.mode === "url" && img.setUrlState("bad")}
            />
          ) : (
            <ImageOff className="w-7 h-7 text-gray-700" />
          )}
        </div>
        {img.hasImage && (
          <button type="button" onClick={img.remove} className="flex items-center gap-1 text-[11px] font-semibold text-gray-400 hover:text-white bg-gray-800 rounded-lg px-2 py-1">
            <X className="w-3 h-3" /> {t("Remove image", "ដករូបភាព")}
          </button>
        )}
      </div>
    </div>
  );
}

