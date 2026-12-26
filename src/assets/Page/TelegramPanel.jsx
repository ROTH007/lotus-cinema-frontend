// Superadmin → System Status → Telegram. Send-only to ONE private admin chat that the owner sets up on the server (token and chat id live in the
// hosting settings and are never shown here). Two manual actions: a test message and today's POS report. Alerts are sent by the server itself.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { TelegramAPI } from "../../api/client";
import { KIND, note, sendError } from "./telegramShared";
import { updatedAt } from "./liveShared";

const card = "bg-[#0F1422] border border-white/10 rounded-2xl p-4 sm:p-6";
const chip = "inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold";
const btn = "rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";

export default function TelegramPanel({ t }) {
  const [st, setSt] = useState(null);
  const [loadErr, setLoadErr] = useState(null);
  const [busy, setBusy] = useState(null); // "test" | "report" while a send is running
  const [confirm, setConfirm] = useState(null); // null | "report" | "hrSummary": a report goes to other people, so one more click
  const [result, setResult] = useState(null); // { ok, text }
  const lock = useRef(false); // a double click is one send (the server refuses the second as well)

  const load = useCallback(async () => {
    try { setSt(await TelegramAPI.status()); setLoadErr(null); } catch (e) { setLoadErr(e); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (kind) => {
    if (lock.current) return;
    lock.current = true; setBusy(kind); setResult(null); setConfirm(null);
    try {
      await TelegramAPI[kind]();
      setResult({ ok: true, text: kind === "test" ? t("Test message sent.", "បានផ្ញើសារសាកល្បង។") : kind === "hrSummary" ? t("Today's HR summary sent.", "បានផ្ញើសង្ខេប HR ថ្ងៃនេះ។") : t("Today's report sent.", "បានផ្ញើរបាយការណ៍ថ្ងៃនេះ។") });
    } catch (e) {
      setResult({ ok: false, text: sendError(e, t) });
    } finally { lock.current = false; setBusy(null); load(); }
  };

  const ready = st && st.configured;
  const test = st && st.environment && st.environment !== "PRODUCTION";
  return (
    <section aria-labelledby="ss-telegram" className={card} data-testid="telegram-panel">
      <h2 id="ss-telegram" className="text-base font-semibold flex items-center gap-2"><Send className="w-5 h-5 text-red-500" aria-hidden="true" />{t("Telegram", "Telegram")}</h2>
      {loadErr && !st ? <p role="alert" className="text-sm text-red-400 mt-3">{sendError(loadErr, t)}</p> : !st ? <div className="py-4" role="status"><Loader2 className="w-5 h-5 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div> : (
        <>
          <div className="flex flex-wrap items-center gap-2 mt-3" data-testid="telegram-status">
            <span className={`${chip} ${ready ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-gray-700/50 text-gray-300 border-gray-600/40"}`}>{ready ? t("Set up", "បានរៀបចំ") : t("Not set up", "មិនទាន់រៀបចំ")}</span>
            {ready && <span className={`${chip} bg-black/20 text-gray-300 border-white/15`}>{t("1 private admin chat", "ក្រុមសន្ទនាឯកជនអ្នកគ្រប់គ្រង ១")}</span>}
            {ready && test && <span className={`${chip} bg-amber-500/15 text-amber-300 border-amber-500/30`}>{t(`Messages are labelled [${st.environment}]`, `សារមានស្លាក [${st.environment}]`)}</span>}
            {st.last && <span className="text-xs text-gray-400">{t(`Last send: ${KIND[st.last.kind] ? KIND[st.last.kind][0] : st.last.kind} at ${updatedAt(st.last.at)} (Phnom Penh time), ${st.last.ok ? "delivered" : "failed"}`, `ការផ្ញើចុងក្រោយ៖ ${KIND[st.last.kind] ? KIND[st.last.kind][1] : st.last.kind} ម៉ោង ${updatedAt(st.last.at)} (ម៉ោងភ្នំពេញ) ${st.last.ok ? "បានដល់" : "បរាជ័យ"}`)}</span>}
          </div>
          {!ready && <p className="text-sm text-gray-400 mt-3">{note("notSet", t)}</p>}

          <div className="flex flex-wrap items-center gap-3 mt-4">
            <button type="button" className={btn} disabled={!ready || !!busy} onClick={() => run("test")} data-testid="telegram-test">
              {busy === "test" ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" aria-hidden="true" /> : null}{t("Send test message", "ផ្ញើសារសាកល្បង")}
            </button>
            {!confirm ? (
              <>
                <button type="button" className={btn} disabled={!ready || !!busy} onClick={() => { setResult(null); setConfirm("report"); }} data-testid="telegram-report">
                  {busy === "report" ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" aria-hidden="true" /> : null}{t("Send today's report", "ផ្ញើរបាយការណ៍ថ្ងៃនេះ")}
                </button>
                <button type="button" className={btn} disabled={!ready || !!busy} onClick={() => { setResult(null); setConfirm("hrSummary"); }} data-testid="telegram-hr-summary">
                  {busy === "hrSummary" ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" aria-hidden="true" /> : null}{t("Send HR summary", "ផ្ញើសង្ខេប HR")}
                </button>
              </>
            ) : (
              <span className="flex flex-wrap items-center gap-2" role="group" aria-label={t("Confirm sending", "បញ្ជាក់ការផ្ញើ")}>
                <span className="text-sm text-amber-200">{confirm === "hrSummary" ? t("Send today's HR summary (counts only) to the admin chat now?", "ផ្ញើសង្ខេប HR ថ្ងៃនេះ (ចំនួនប៉ុណ្ណោះ) ទៅក្រុមសន្ទនាអ្នកគ្រប់គ្រងឥឡូវនេះ?") : t("Send today's POS report to the admin chat now?", "ផ្ញើរបាយការណ៍ POS ថ្ងៃនេះទៅក្រុមសន្ទនាអ្នកគ្រប់គ្រងឥឡូវនេះ?")}</span>
                <button type="button" className={`${btn} border-red-500/50 bg-red-600/20`} onClick={() => run(confirm)} data-testid="telegram-report-confirm">{t("Yes, send", "បាទ/ចាស ផ្ញើ")}</button>
                <button type="button" className={btn} onClick={() => setConfirm(null)}>{t("Cancel", "បោះបង់")}</button>
              </span>
            )}
          </div>
          {result && <p role={result.ok ? "status" : "alert"} data-testid="telegram-result" className={`text-sm mt-3 ${result.ok ? "text-emerald-300" : "text-red-400"}`}>{result.text}</p>}

          <div className="mt-4 space-y-1.5 text-xs text-gray-400 leading-relaxed">
            <p>{note("alerts", t)}</p>
            <p>{note("report", t)}</p>
            <p>{note("hr", t)}</p>
            <p>{note("restart", t)}</p>
          </div>
        </>
      )}
    </section>
  );
}
