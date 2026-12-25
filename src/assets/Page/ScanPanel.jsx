// HR-4b: scan an employee card to record attendance. STAFF-operated: a signed-in HR / Superadmin / manager holds a phone or tablet. The camera starts only on a tap and is
// stopped after a scan, on Cancel, when the page is hidden and when the screen is left (the shared hook releases every track). Nothing is recorded by the scan itself:
// the server answers with a PREVIEW (name, position, shift, the photo to compare with the face, the one allowed action) and a 60-second single-use ticket; one tap on
// the big button records it. The QR text is kept only inside the scan handler: it is not put in state, a URL or storage, and only a Lotus card QR is ever sent.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, LogIn, LogOut, ScanLine, UserRound, X } from "lucide-react";
import { HrAPI } from "../../api/client";
import { useCameraScanner } from "../../kiosk/useCameraScanner";
import { attError, clockText } from "./attendanceShared";
import { DEPARTMENTS, branchName, displayName } from "./hrShared";
import { actionLabel, parseCardQr, scanError, secondsLeft } from "./scanShared";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6 min-w-0";
const input = "rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-red-500";
const big = "w-full rounded-2xl border border-red-500/60 bg-red-600/40 hover:bg-red-600/55 px-6 py-5 text-lg font-bold flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed";
const quiet = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50";

export default function ScanPanel({ t, isKhmer, meta }) {
  const branches = meta.branches;
  const [cinemaId, setCinemaId] = useState(branches.length ? branches[0].cinemaId : "");
  const [phase, setPhase] = useState("idle"); // idle | scanning | checking | preview | confirming | done
  const [preview, setPreview] = useState(null); // { ticket, expiresAt, action, person, shift, photo }
  const [done, setDone] = useState(null); // { action, at, item }
  const [problem, setProblem] = useState(null); // plain words
  const [left, setLeft] = useState(0);
  const branchRef = useRef(cinemaId); branchRef.current = cinemaId;

  const fail = useCallback((e) => { setPreview(null); setPhase("idle"); setProblem(scanError(e, t, attError)); }, [t]);
  const onResult = useCallback(async (text) => {
    const token = parseCardQr(text); // a local value: never state, never logged
    if (!token) { setPhase("idle"); setProblem(scanError("NOT_EMPLOYEE_CARD", t)); return; } // another kind of QR: nothing is sent
    setPhase("checking");
    try {
      const r = await HrAPI.scanCard(token, Number(branchRef.current));
      setPreview(r); setLeft(secondsLeft(r.expiresAt)); setPhase("preview");
    } catch (e) { fail(e); }
  }, [t, fail]);
  const onError = useCallback((code) => { setPhase("idle"); setProblem(scanError(code, t)); }, [t]);
  const scanner = useCameraScanner({ onResult, onError });
  const { videoRef, status, start, stop } = scanner;

  const begin = () => { setProblem(null); setDone(null); setPreview(null); setPhase("scanning"); start(); };
  const cancel = () => { stop(); setPreview(null); setPhase("idle"); };
  // the camera is released the moment the page is hidden or left (unmount is handled by the hook itself)
  useEffect(() => {
    const off = () => { if (document.hidden) { stop(); setPhase((p) => (p === "scanning" ? "idle" : p)); } };
    const gone = () => stop();
    document.addEventListener("visibilitychange", off); window.addEventListener("pagehide", gone);
    return () => { document.removeEventListener("visibilitychange", off); window.removeEventListener("pagehide", gone); };
  }, [stop]);
  // the 60-second countdown (the server enforces it; this shows it and drops a dead preview)
  useEffect(() => {
    if (phase !== "preview" || !preview) return undefined;
    const id = setInterval(() => {
      const s = secondsLeft(preview.expiresAt); setLeft(s);
      if (s <= 0) { setPreview(null); setPhase("idle"); setProblem(scanError("TICKET_EXPIRED", t)); }
    }, 500);
    return () => clearInterval(id);
  }, [phase, preview, t]);

  const confirm = async () => {
    setPhase("confirming");
    try { const r = await HrAPI.confirmScan(preview.ticket); setPreview(null); setDone(r); setPhase("done"); }
    catch (e) { fail(e); }
  };

  const scanning = phase === "scanning" || status === "starting" || status === "scanning";
  const p = preview && preview.person;
  const dep = p && DEPARTMENTS[p.department] ? DEPARTMENTS[p.department] : null;
  return (
    <section className={`${card} space-y-4`} aria-labelledby="scan-h" data-testid="scan-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="scan-h" className="text-lg font-semibold flex items-center gap-2"><ScanLine className="w-5 h-5 text-red-400" aria-hidden="true" />{t("Scan an employee card", "ស្កេនប័ណ្ណនិយោជិត")}</h2>
        <select className={input} value={cinemaId} onChange={(e) => setCinemaId(e.target.value)} disabled={phase !== "idle" && phase !== "done"} aria-label={t("Branch", "សាខា")} data-testid="scan-branch">
          {branches.map((b) => <option key={b.cinemaId} value={b.cinemaId}>{branchName(b, t, isKhmer)}</option>)}
        </select>
      </div>

      {problem && <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200 flex items-start gap-2" role="alert" data-testid="scan-problem"><AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />{problem}</p>}

      <div className={scanning ? "space-y-3" : "hidden"}>
        <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-black aspect-[4/3] max-w-xl mx-auto">
          <video ref={videoRef} className="w-full h-full object-cover" playsInline muted aria-label={t("Camera view", "ទិដ្ឋភាពកាមេរ៉ា")} data-testid="scan-video" />
          <div className="absolute inset-8 rounded-2xl border-2 border-red-500/70 pointer-events-none" aria-hidden="true" />
        </div>
        <p className="text-center text-sm text-gray-300" role="status">{status === "starting" ? t("Starting the camera…", "កំពុងបើកកាមេរ៉ា…") : t("Hold the card's QR code in front of the camera.", "ដាក់ QR របស់ប័ណ្ណនៅមុខកាមេរ៉ា។")}</p>
        <button type="button" className={`${quiet} mx-auto`} onClick={cancel} data-testid="scan-cancel"><X className="w-4 h-4" aria-hidden="true" />{t("Cancel", "បោះបង់")}</button>
      </div>

      {phase === "idle" && (
        <button type="button" className={big} onClick={begin} disabled={!cinemaId} data-testid="scan-start"><ScanLine className="w-6 h-6" aria-hidden="true" />{t("Start the camera and scan", "បើកកាមេរ៉ា ហើយស្កេន")}</button>
      )}
      {phase === "checking" && <div className="flex items-center justify-center gap-3 py-8 text-gray-300" role="status"><Loader2 className="w-6 h-6 animate-spin text-red-500" aria-hidden="true" />{t("Checking the card…", "កំពុងពិនិត្យប័ណ្ណ…")}</div>}

      {(phase === "preview" || phase === "confirming") && preview && (
        <div className="space-y-4" data-testid="scan-preview">
          <p className="text-sm text-gray-300">{t("Compare the photo with the person in front of you.", "ប្រៀបធៀបរូបថតជាមួយអ្នកដែលនៅចំពោះមុខ។")}</p>
          <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
            {preview.photo
              ? <img src={preview.photo} alt={t("Photo on file", "រូបថតក្នុងឯកសារ")} className="w-44 aspect-[3/4] object-cover rounded-2xl border border-white/20" data-testid="scan-photo" />
              : <div className="w-44 aspect-[3/4] rounded-2xl border border-dashed border-yellow-500/50 bg-yellow-500/5 flex flex-col items-center justify-center gap-2 text-yellow-200 text-xs text-center p-3" data-testid="scan-no-photo"><UserRound className="w-10 h-10" aria-hidden="true" />{t("No photo on file. Check who this is another way.", "គ្មានរូបថតក្នុងឯកសារ។ សូមផ្ទៀងផ្ទាត់តាមវិធីផ្សេង។")}</div>}
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-2xl font-bold break-words" data-testid="scan-name">{displayName(p, isKhmer)}</p>
              {(isKhmer ? p.fullName : p.fullNameKm) && <p className="text-gray-400">{isKhmer ? p.fullName : p.fullNameKm}</p>}
              <p className="mt-1 text-gray-200">{p.position}{dep ? ` · ${t(dep[0], dep[1])}` : ""}</p>
              <p className="text-xs text-gray-500">{p.number}</p>
              <p className="mt-3 text-sm text-gray-200" data-testid="scan-shift">{t("Shift", "វេន")} {preview.shift.startTime}–{preview.shift.endTime}{preview.shift.overnight ? " +1" : ""} · {preview.shift.date}</p>
              {p.onLeave && <p className="mt-2 inline-block rounded-full border border-yellow-500/40 bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-300">{t("Marked on leave", "កំពុងឈប់សម្រាក")}</p>}
            </div>
          </div>
          <button type="button" className={big} onClick={confirm} disabled={phase === "confirming"} data-testid="scan-confirm">
            {phase === "confirming" ? <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" /> : preview.action === "IN" ? <LogIn className="w-6 h-6" aria-hidden="true" /> : <LogOut className="w-6 h-6" aria-hidden="true" />}
            {actionLabel(preview.action, t)}
          </button>
          <div className="flex items-center justify-between gap-3">
            <button type="button" className={quiet} onClick={cancel} disabled={phase === "confirming"} data-testid="scan-cancel-preview"><X className="w-4 h-4" aria-hidden="true" />{t("Not this person", "មិនមែនអ្នកនេះ")}</button>
            <span className="text-xs text-gray-400" role="timer" data-testid="scan-countdown">{t(`Confirm within ${left} s`, `បញ្ជាក់ក្នុង ${left} វិ`)}</span>
          </div>
        </div>
      )}

      {phase === "done" && done && (
        <div className="space-y-4 text-center" data-testid="scan-done">
          <CheckCircle2 className="w-14 h-14 mx-auto text-emerald-400" aria-hidden="true" />
          <p className="text-xl font-bold" role="status">{done.action === "IN" ? t("Checked in", "បានចូលធ្វើការ") : t("Checked out", "បានចេញពីការងារ")}</p>
          <p className="text-gray-200">{displayName(done.item.employee, isKhmer)} · {clockText(done.at, done.item.date)}</p>
          <button type="button" className={big} onClick={begin} data-testid="scan-next"><ScanLine className="w-6 h-6" aria-hidden="true" />{t("Scan the next card", "ស្កេនប័ណ្ណបន្ទាប់")}</button>
        </div>
      )}
    </section>
  );
}
