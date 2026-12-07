// Helpers for the Manager → Offers and → Locations editors (no components here,
// so the component file next to it stays fast-refresh friendly).
import { useEffect, useState } from "react";
import { ImagesAPI, assetUrl } from "../../api/client";

const MAX_BYTES = 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
export const OWN_IMAGE = /^\/api\/images\/\d+$/;

export const inputCls =
  "w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-600";

export const STATUS = {
  active: { en: "Active", km: "សកម្ម", cls: "bg-green-500/15 text-green-400 border-green-500/30" },
  scheduled: { en: "Scheduled", km: "បានកំណត់ពេល", cls: "bg-blue-500/15 text-blue-300 border-blue-500/30" },
  ended: { en: "Ended", km: "បានបញ្ចប់", cls: "bg-gray-700/40 text-gray-400 border-gray-600/40" },
  off: { en: "Off", km: "បិទ", cls: "bg-gray-800 text-gray-500 border-gray-700" },
};

// off | scheduled | ended | active, for anything with isActive / startAt / endAt
export function statusOf(x, today) {
  if (!x.isActive) return "off";
  if (x.startAt && x.startAt > today) return "scheduled";
  if (x.endAt && x.endAt < today) return "ended";
  return "active";
}

/* ------------------------------------------------------------------ */
/* Optional image: upload or https URL                                 */
/* ------------------------------------------------------------------ */

// State for one image field. Nothing is uploaded until resolve() runs (on Save),
// so cancelling a form never leaves a file behind. After a successful upload the
// url is remembered, so a failed Save followed by a retry does not upload twice.
export function useImageField(initialUrl, t) {
  const startOwn = OWN_IMAGE.test(initialUrl || "");
  const startUrl = !!initialUrl && !startOwn;
  const [mode, setMode] = useState(startUrl ? "url" : "upload");
  const [kept, setKept] = useState(startOwn ? initialUrl : "");
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [uploaded, setUploaded] = useState("");
  const [urlInput, setUrlInput] = useState(startUrl ? initialUrl : "");
  const [urlState, setUrlState] = useState(startUrl ? "ok" : "idle"); // idle | loading | ok | bad
  const [err, setErr] = useState(null);

  // free the local preview URL
  useEffect(() => () => filePreview && URL.revokeObjectURL(filePreview), [filePreview]);

  const pickFile = (e) => {
    const fl = e.target.files?.[0];
    e.target.value = "";
    if (!fl) return;
    if (!TYPES.includes(fl.type)) return setErr(t("Only JPG, PNG or WebP images are allowed.", "អនុញ្ញាតតែរូបភាព JPG, PNG ឬ WebP ប៉ុណ្ណោះ។"));
    if (fl.size > MAX_BYTES) return setErr(t("Image must be 1 MB or smaller.", "រូបភាពត្រូវមានទំហំមិនលើស 1 MB។"));
    setErr(null);
    setUploaded("");
    setFile(fl);
    setFilePreview(URL.createObjectURL(fl));
  };

  const urlTrim = urlInput.trim();
  const urlIsHttps = (() => {
    try {
      return new URL(urlTrim).protocol === "https:";
    } catch {
      return false;
    }
  })();

  const hasUpload = !!(file || uploaded || kept);
  const hasImage = mode === "upload" ? hasUpload : !!urlTrim;
  const previewSrc = mode === "upload" ? filePreview || assetUrl(uploaded || kept) || null : urlIsHttps ? urlTrim : null;
  // an image is optional, but a URL that was typed must load before Save
  const ready = mode === "upload" ? true : !urlTrim || (urlIsHttps && urlState === "ok");

  const remove = () => {
    setFile(null);
    setFilePreview(null);
    setUploaded("");
    setKept("");
    setUrlInput("");
    setUrlState("idle");
    setErr(null);
  };

  // The value to save: "" (no image), an https URL, or a freshly uploaded /api/images/<id>.
  const resolve = async () => {
    if (mode === "url") return urlTrim;
    if (file) {
      const r = await ImagesAPI.upload(file);
      setUploaded(r.imageUrl);
      setFile(null);
      setFilePreview(null);
      return r.imageUrl;
    }
    return uploaded || kept || "";
  };

  return { mode, setMode, file, pickFile, urlInput, setUrlInput, urlState, setUrlState, urlTrim, urlIsHttps, hasImage, previewSrc, ready, remove, resolve, err, setErr };
}

// "2026-12-05" style label helper for lists
export const dayRange = (t, x) =>
  `${x.startAt || t("any start", "គ្មានថ្ងៃចាប់ផ្តើម")} → ${x.endAt || t("no end", "គ្មានថ្ងៃបញ្ចប់")}`;
