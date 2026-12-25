// HR-4a: the "Employee card" section of the employee page (HR and Superadmin): the private photo, issue / reissue / revoke, and the card history.
// The server never sends a token again after issue: this screen can only show that a card exists, since when, and why old ones stopped.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, Camera, Loader2, ShieldOff, UserRound } from "lucide-react";
import { HrAPI } from "../../api/client";
import { PhotoDialog, PrintDialog, ReasonDialog } from "./CardDialogs";
import { cardSerial, photoFileProblem, revokeKind } from "./cardShared";
import { hrError } from "./hrShared";
import { formatShop } from "./posShared";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6 min-w-0";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-sm font-semibold disabled:opacity-50";
const primary = "rounded-xl border border-red-500/50 bg-red-600/25 hover:bg-red-600/40 px-3 py-1.5 text-sm font-semibold disabled:opacity-50";
const chip = "inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold";

export default function CardPanel({ t, emp, canEdit, onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [dialog, setDialog] = useState(null); // photo | reissue | revoke
  const [file, setFile] = useState(null);
  const [issued, setIssued] = useState(null); // { token, card } : in memory only, until the print dialog closes
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const input = useRef(null);
  const ended = emp.status === "ENDED";

  const load = useCallback(async () => {
    try { setData(await HrAPI.card(emp.id)); setError(null); } catch (e) { setError(e); }
  }, [emp.id]);
  useEffect(() => { load(); }, [load]);
  const photoId = data && data.photo ? data.photo.id : null;
  useEffect(() => { // the photo is fetched with the signed-in session (it has no public address) and shown from memory
    let url = null, dead = false;
    if (photoId) HrAPI.photo(emp.id).then((b) => { if (!dead) { url = URL.createObjectURL(b); setPhotoUrl(url); } }).catch(() => {});
    else setPhotoUrl(null);
    return () => { dead = true; if (url) URL.revokeObjectURL(url); };
  }, [emp.id, photoId]);

  const pick = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    const why = photoFileProblem(f);
    if (why) return setMsg({ ok: false, text: why === "TYPE" ? t("Choose a JPG, PNG or WebP picture.", "សូមជ្រើសរូបភាព JPG, PNG ឬ WebP។") : why === "SIZE" ? t("That file is too large (12 MB at most).", "ឯកសារនោះធំពេក (អតិបរមា ១២ MB)។") : t("That file is empty.", "ឯកសារនោះទទេ។") });
    setMsg(null); setFile(f); setDialog("photo");
  };
  const issue = async () => {
    setBusy(true); setMsg(null);
    try { const r = await HrAPI.issueCard(emp.id); setIssued({ token: r.token, card: r.card }); await load(); onChanged?.(); } catch (e) { setMsg({ ok: false, text: hrError(e, t) }); } finally { setBusy(false); }
  };

  if (error && !data) return (<section className={card} data-testid="hr-card"><p className="text-sm text-red-400" role="alert">{hrError(error, t)}</p></section>);
  if (!data) return (<section className={card} data-testid="hr-card"><Loader2 className="w-5 h-5 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></section>);
  const cur = data.card;
  return (
    <section aria-labelledby="hr-card-h" className={card} data-testid="hr-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="hr-card-h" className="text-base font-semibold">{t("Employee card", "ប័ណ្ណនិយោជិត")}</h3>
        {cur ? <span className={`${chip} border-green-500/40 bg-green-500/10 text-green-300`} data-testid="card-status">{t("Issued", "បានចេញ")} {cardSerial(cur)}</span> : <span className={`${chip} border-white/15 bg-white/5 text-gray-300`} data-testid="card-status">{t("No card", "គ្មានប័ណ្ណ")}</span>}
      </div>
      {!data.configured ? <p className="text-sm text-amber-200 mt-3" role="alert" data-testid="card-not-configured">{t("Employee cards are not configured on this server yet (the card secret is missing). Ask the system owner; nothing can be issued until then.", "ប័ណ្ណនិយោជិតមិនទាន់បានរៀបចំលើម៉ាស៊ីនមេនេះទេ (ខ្វះសោសម្ងាត់ប័ណ្ណ)។ សូមទាក់ទងម្ចាស់ប្រព័ន្ធ។ មិនអាចចេញប័ណ្ណបានទេរហូតដល់ពេលនោះ។")}</p> : null}
      <div className="mt-4 grid gap-5 sm:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-[120px] h-[160px] rounded-xl border border-white/15 bg-black/30 overflow-hidden flex items-center justify-center" data-testid="card-photo">
            {photoUrl ? <img src={photoUrl} alt={t("Employee photo", "រូបថតនិយោជិត")} className="w-full h-full object-cover" /> : <UserRound className="w-10 h-10 text-gray-600" aria-hidden="true" />}
          </div>
          {canEdit && !ended ? (
            <>
              <button type="button" className={btn} onClick={() => input.current && input.current.click()} data-testid="card-photo-pick"><Camera className="w-4 h-4 inline mr-2" aria-hidden="true" />{photoUrl ? t("Replace photo", "ប្ដូររូបថត") : t("Add photo", "បន្ថែមរូបថត")}</button>
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} data-testid="card-photo-input" aria-label={t("Choose a photo", "ជ្រើសរូបថត")} />
            </>
          ) : null}
          <p className="text-[11px] text-gray-500 text-center max-w-[160px]">{t("Private: only HR and Superadmin see it.", "ឯកជន៖ មានតែ HR និង Superadmin ទេដែលឃើញ។")}</p>
        </div>
        <div className="min-w-0 space-y-3">
          {cur ? (
            <p className="text-sm text-gray-300" data-testid="card-since">{t(`Issued ${formatShop(cur.issuedAt)}${cur.issuedBy ? ` by ${cur.issuedBy}` : ""}.`, `ចេញនៅ ${formatShop(cur.issuedAt)}${cur.issuedBy ? ` ដោយ ${cur.issuedBy}` : ""}។`)}</p>
          ) : (
            <p className="text-sm text-gray-400">{ended ? t("This employment has ended: no card can be issued.", "ការងារនេះបានបញ្ចប់ ដូច្នេះមិនអាចចេញប័ណ្ណបានទេ។") : data.photo ? t("This person has a photo and no card yet.", "បុគ្គលនេះមានរូបថត ប៉ុន្តែមិនទាន់មានប័ណ្ណទេ។") : t("Add the photo first: the card shows it.", "សូមបន្ថែមរូបថតជាមុនសិន ព្រោះប័ណ្ណបង្ហាញរូបថត។")}</p>
          )}
          <p className="text-xs text-gray-500">{t("The QR code on the card holds only a random code, no personal details. It is shown once, when the card is issued; a lost or damaged card is replaced by a new one and the old one stops working.", "កូដ QR លើប័ណ្ណមានតែកូដចៃដន្យប៉ុណ្ណោះ គ្មានព័ត៌មានផ្ទាល់ខ្លួនទេ។ វាបង្ហាញតែម្ដងគត់ ពេលចេញប័ណ្ណ។ ប័ណ្ណបាត់ ឬខូចត្រូវជំនួសដោយប័ណ្ណថ្មី ហើយប័ណ្ណចាស់នឹងឈប់ដំណើរការ។")}</p>
          {canEdit && !ended ? (
            <div className="flex flex-wrap gap-2">
              {!cur ? <button type="button" className={primary} disabled={busy || !data.photo || !data.configured} onClick={issue} data-testid="card-issue"><BadgeCheck className="w-4 h-4 inline mr-2" aria-hidden="true" />{t("Issue card", "ចេញប័ណ្ណ")}</button> : (
                <>
                  <button type="button" className={primary} disabled={busy || !data.configured} onClick={() => setDialog("reissue")} data-testid="card-reissue">{t("Reissue (replace the card)", "ចេញប័ណ្ណថ្មី (ជំនួសប័ណ្ណ)")}</button>
                  <button type="button" className={btn} disabled={busy} onClick={() => setDialog("revoke")} data-testid="card-revoke"><ShieldOff className="w-4 h-4 inline mr-2" aria-hidden="true" />{t("Revoke", "ដកហូត")}</button>
                </>
              )}
            </div>
          ) : null}
          {msg ? <p className={`text-sm ${msg.ok ? "text-green-300" : "text-red-400"}`} role={msg.ok ? "status" : "alert"} data-testid="card-msg">{msg.text}</p> : null}
        </div>
      </div>
      {data.history.length ? (
        <div className="mt-5" data-testid="card-history">
          <h4 className="text-sm font-semibold text-gray-300">{t("Earlier cards", "ប័ណ្ណមុនៗ")}</h4>
          <ul className="mt-2 divide-y divide-white/5 text-sm">
            {data.history.map((h) => (
              <li key={h.id} className="py-2 flex flex-wrap gap-x-4 gap-y-1">
                <span className="font-mono text-gray-300">{cardSerial(h)}</span>
                <span className="text-gray-400">{formatShop(h.issuedAt)} → {formatShop(h.revokedAt)}</span>
                <span className="text-red-300">{revokeKind(h.revokeKind, t)}</span>
                <span className="text-gray-400 min-w-0 break-words">{h.revokeReason}{h.revokedBy ? ` · ${h.revokedBy}` : ""}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {dialog === "photo" && file ? <PhotoDialog t={t} emp={emp} file={file} onClose={() => { setDialog(null); setFile(null); }} onDone={async () => { setDialog(null); setFile(null); setMsg({ ok: true, text: t("Photo saved.", "បានរក្សាទុករូបថត។") }); await load(); onChanged?.(); }} /> : null}
      {dialog === "reissue" ? (
        <ReasonDialog t={t} title={t("Reissue the card", "ចេញប័ណ្ណថ្មី")} label={t("Why is the card replaced?", "ហេតុអ្វីបានជំនួសប័ណ្ណ?")} submitLabel={t("Reissue", "ចេញថ្មី")}
          intro={t("The current card stops working at once and a new one is made. You can print it next.", "ប័ណ្ណបច្ចុប្បន្នឈប់ដំណើរការភ្លាមៗ ហើយប័ណ្ណថ្មីត្រូវបានបង្កើត។ បន្ទាប់មកអ្នកអាចបោះពុម្ពវា។")}
          onClose={() => setDialog(null)} onSubmit={async (reason) => { const r = await HrAPI.reissueCard(emp.id, reason); setDialog(null); setIssued({ token: r.token, card: r.card }); await load(); onChanged?.(); }} />
      ) : null}
      {dialog === "revoke" ? (
        <ReasonDialog t={t} title={t("Revoke the card", "ដកហូតប័ណ្ណ")} label={t("Why is the card revoked?", "ហេតុអ្វីបានដកហូតប័ណ្ណ?")} submitLabel={t("Revoke card", "ដកហូតប័ណ្ណ")}
          intro={t("The card stops working at once. This cannot be undone; a new card can be issued afterwards.", "ប័ណ្ណឈប់ដំណើរការភ្លាមៗ។ មិនអាចត្រឡប់វិញបានទេ ប៉ុន្តែអាចចេញប័ណ្ណថ្មីបន្ទាប់ពីនេះ។")}
          onClose={() => setDialog(null)} onSubmit={async (reason) => { await HrAPI.revokeCard(emp.id, reason); setDialog(null); setMsg({ ok: true, text: t("The card was revoked.", "ប័ណ្ណត្រូវបានដកហូត។") }); await load(); onChanged?.(); }} />
      ) : null}
      {issued ? <PrintDialog t={t} emp={emp} card={issued.card} token={issued.token} photoUrl={photoUrl} onClose={() => setIssued(null)} onPrinted={onChanged} /> : null}
    </section>
  );
}
