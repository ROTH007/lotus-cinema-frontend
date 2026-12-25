// HR-4a dialogs: choose and crop the photo, give a reason (reissue / revoke), print the card. The QR token lives ONLY in the props and state of the print dialog:
// it is never written to storage, never put in a URL and never logged, and it is gone when the dialog closes.
import React, { useEffect, useRef, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { HrAPI } from "../../api/client";
import { Modal } from "./AccountDialogs";
import { CardBack, CardFront, PrintRoot } from "./CardPrint";
import { LAYOUTS, PHOTO, cropRect, fontsReady, lowResolution, printCss } from "./cardShared";
import { hrError } from "./hrShared";

const input = "w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-red-500";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";
const primary = "rounded-xl border border-red-500/50 bg-red-600/25 hover:bg-red-600/40 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";

// ---- the photo: pick the part of the picture that shows the face, 3:4, then upload a small JPEG
export function PhotoDialog({ t, emp, file, onClose, onDone }) {
  const [img, setImg] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [px, setPx] = useState(0.5);
  const [py, setPy] = useState(0.4);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const canvas = useRef(null);
  const tRef = useRef(t); tRef.current = t; // `t` is a new function on every render: it must not restart the loading below
  useEffect(() => { // no object URL: the picture is decoded straight from the file (EXIF rotation applied), so nothing has to be revoked
    let dead = false, bmp = null;
    createImageBitmap(file, { imageOrientation: "from-image" }).then((x) => { if (dead) x.close(); else { bmp = x; setImg(x); } })
      .catch(() => { if (!dead) setError(tRef.current("That file could not be opened as a picture.", "មិនអាចបើកឯកសារនោះជារូបភាពបានទេ។")); });
    return () => { dead = true; if (bmp) bmp.close(); };
  }, [file]);
  const rect = img ? cropRect(img.width, img.height, zoom, px, py) : null;
  useEffect(() => {
    if (!img || !canvas.current) return;
    const c = canvas.current, g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, c.width, c.height);
  });
  const save = async () => {
    setBusy(true); setError(null);
    try {
      const c = document.createElement("canvas"); c.width = PHOTO.w; c.height = PHOTO.h; // re-drawn from the pixels: nothing else of the original file travels
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, c.width, c.height);
      const blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", PHOTO.quality));
      onDone(await HrAPI.uploadPhoto(emp.id, blob));
    } catch (e) { setError(e && e.code ? hrError(e, t) : t("The photo could not be prepared. Try another picture.", "មិនអាចរៀបចំរូបថតបានទេ។ សូមសាកល្បងរូបផ្សេង។")); setBusy(false); }
  };
  return (
    <Modal title={t("Employee photo", "រូបថតនិយោជិត")} onClose={onClose} busy={busy}>
      <div className="mt-4 space-y-3" data-testid="card-photo-dialog">
        <p className="text-sm text-gray-300">{t("Move the picture so the face is in the frame. The photo is private: only HR and Superadmin see it, and the file is rebuilt without camera details (location, device).", "រំកិលរូបភាពឱ្យមុខនៅក្នុងស៊ុម។ រូបថតនេះជាឯកជន៖ មានតែ HR និង Superadmin ទេដែលឃើញ ហើយឯកសារត្រូវបានបង្កើតឡើងវិញដោយគ្មានព័ត៌មានកាមេរ៉ា (ទីតាំង ឧបករណ៍)។")}</p>
        <div className="flex justify-center"><canvas ref={canvas} width={240} height={320} className="rounded-xl border border-white/15 bg-black/40" aria-label={t("Photo preview", "មើលរូបថតជាមុន")} /></div>
        {img ? (
          <div className="grid gap-2 text-sm">
            <label className="flex items-center gap-3">{t("Zoom", "ពង្រីក")}<input type="range" min="1" max="4" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1" data-testid="card-zoom" /></label>
            <label className="flex items-center gap-3">{t("Left / right", "ឆ្វេង / ស្ដាំ")}<input type="range" min="0" max="1" step="0.01" value={px} onChange={(e) => setPx(Number(e.target.value))} className="flex-1" /></label>
            <label className="flex items-center gap-3">{t("Up / down", "លើ / ក្រោម")}<input type="range" min="0" max="1" step="0.01" value={py} onChange={(e) => setPy(Number(e.target.value))} className="flex-1" /></label>
            {rect && lowResolution(rect) ? <p className="text-amber-200">{t("This picture is small, so the photo may look soft. A clearer picture is better.", "រូបភាពនេះតូច ដូច្នេះរូបថតអាចមិនច្បាស់។ រូបភាពច្បាស់ជាងនេះប្រសើរជាង។")}</p> : null}
          </div>
        ) : error ? null : <div className="flex justify-center py-2"><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /></div>}
        {error ? <p role="alert" className="text-sm text-red-400" data-testid="hr-dialog-error">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className={btn} onClick={onClose} disabled={busy}>{t("Cancel", "បោះបង់")}</button>
          <button type="button" className={primary} onClick={save} disabled={busy || !img} data-testid="card-photo-save">{busy ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" aria-hidden="true" /> : null}{t("Use this photo", "ប្រើរូបថតនេះ")}</button>
        </div>
      </div>
    </Modal>
  );
}

// ---- reissue and revoke both need a reason
export function ReasonDialog({ t, title, intro, label, submitLabel, onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    try { await onSubmit(reason.trim()); } catch (x) { setError(hrError(x, t)); setBusy(false); }
  };
  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="mt-4 space-y-3" data-testid="card-reason-form">
        <p className="text-sm text-gray-300">{intro}</p>
        <div>
          <label htmlFor="card-reason" className="block text-xs font-semibold text-gray-300 mb-1">{label}</label>
          <textarea id="card-reason" data-autofocus className={input} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        {error ? <p role="alert" className="text-sm text-red-400" data-testid="hr-dialog-error">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" className={btn} onClick={onClose} disabled={busy}>{t("Cancel", "បោះបង់")}</button>
          <button type="submit" className={primary} disabled={busy || reason.trim().length < 3} data-testid="hr-dialog-submit">{busy ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" aria-hidden="true" /> : null}{submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

// ---- print: shown right after issue / reissue. The QR is in memory only and is NOT shown again once this closes.
export function PrintDialog({ t, emp, card, token, photoUrl, onClose, onPrinted }) {
  const [layout, setLayout] = useState("CR80");
  const [printed, setPrinted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const print = async () => {
    const style = document.createElement("style"); style.id = "lotus-card-print-style"; style.textContent = printCss(layout); document.head.appendChild(style);
    const done = () => { style.remove(); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    await fontsReady();
    window.print(); // blocks until the print dialog is closed in most browsers
    setPrinted(true);
    HrAPI.cardPrinted(emp.id, layout).catch(() => {}).finally(() => onPrinted?.()); // an audit note (layout, card id): never the token; then the history is refreshed
    setTimeout(done, 1500);
  };
  const close = () => { if (!printed && !leaving) setLeaving(true); else onClose(); };
  const front = <CardFront emp={emp} photoUrl={photoUrl} card={card} />, back = <CardBack token={token} card={card} />;
  return (
    <Modal title={t("Print the card", "បោះពុម្ពប័ណ្ណ")} onClose={close} wide>
      <div className="mt-4 space-y-4" data-testid="card-print-dialog">
        <p className="text-sm text-amber-200" role="note">{t("This QR code is shown only once, now. If the card is lost or damaged, issue a new one: the old card stops working.", "កូដ QR នេះបង្ហាញតែម្ដងគត់ គឺឥឡូវនេះ។ ប្រសិនបើប័ណ្ណបាត់ ឬខូច សូមចេញប័ណ្ណថ្មី៖ ប័ណ្ណចាស់នឹងឈប់ដំណើរការ។")}</p>
        <fieldset className="flex flex-wrap gap-4 text-sm">
          <legend className="sr-only">{t("Paper", "ក្រដាស")}</legend>
          {LAYOUTS.map((l) => (
            <label key={l} className="flex items-center gap-2"><input type="radio" name="card-layout" checked={layout === l} onChange={() => setLayout(l)} data-testid={`card-layout-${l}`} />
              {l === "CR80" ? t("CR80 plastic card (85.6 × 54 mm), front then back", "ប័ណ្ណផ្លាស្ទិច CR80 (៨៥.៦ × ៥៤ ម.ម) ខាងមុខ បន្ទាប់មកខាងក្រោយ") : t("A4 sheet with cut marks", "ក្រដាស A4 មានសញ្ញាកាត់")}</label>
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-4 justify-center overflow-x-auto" data-testid="card-preview">{front}{back}</div>
        {leaving && !printed ? <p role="alert" className="text-sm text-red-300" data-testid="card-leave-warning">{t("You have not printed it. Closing now loses the QR code for good (you can issue a new card). Close anyway?", "អ្នកមិនទាន់បានបោះពុម្ពទេ។ ការបិទឥឡូវនេះនឹងបាត់កូដ QR ជាអចិន្ត្រៃយ៍ (អ្នកអាចចេញប័ណ្ណថ្មីបាន)។ បិទទេ?")}</p> : null}
        {printed ? <p className="text-sm text-green-300" role="status" data-testid="card-printed">{t("Sent to the printer. Check the card scans before handing it over.", "បានផ្ញើទៅម៉ាស៊ីនបោះពុម្ព។ សូមពិនិត្យថាប័ណ្ណអាចស្កេនបាន មុនប្រគល់ឱ្យ។")}</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" className={btn} onClick={close} data-testid="card-print-close">{leaving && !printed ? t("Close anyway", "បិទទោះយ៉ាងណា") : t("Close", "បិទ")}</button>
          <button type="button" className={primary} onClick={print} data-testid="card-print-go"><Printer className="w-4 h-4 inline mr-2" aria-hidden="true" />{printed ? t("Print again", "បោះពុម្ពម្ដងទៀត") : t("Print", "បោះពុម្ព")}</button>
        </div>
      </div>
      <PrintRoot layout={layout} front={front} back={back} />
    </Modal>
  );
}
