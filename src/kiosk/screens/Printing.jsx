// Print animation only: a CSS printer, a ticket sliding out, a progress bar.
// `real` marks a ticket the agent already printed. Nothing here talks to a real printer (no window.print, no printer API).
import React, { useEffect, useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import TicketPreview from "../TicketPreview";

const TOTAL_MS = 4600;
const TICK_MS = 100;

export default function Printing({ booking, onDone, real }) {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => {
      const p = Math.min(100, Math.round(((Date.now() - started) / TOTAL_MS) * 100));
      setProgress(p);
      if (p >= 100) clearInterval(timer);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (progress < 100) return undefined;
    const done = setTimeout(onDone, 800);
    return () => clearTimeout(done);
  }, [progress, onDone]);

  const phase =
    progress < 25
      ? t("Preparing your tickets…", "កំពុងរៀបចំសំបុត្ររបស់អ្នក…")
      : progress < 100
      ? t("Printing…", "កំពុងបោះពុម្ព…")
      : t("Finishing up…", "កំពុងបញ្ចប់…");

  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 sm:px-8 py-8 text-center">
      <h1 ref={headingRef} tabIndex={-1} className="text-3xl sm:text-5xl font-extrabold outline-none">
        {t("Printing your tickets", "កំពុងបោះពុម្ពសំបុត្ររបស់អ្នក")}
      </h1>
      {!real && <p className="mt-2 text-gray-400">{t("Prototype: nothing is really printed.", "គំរូ៖ មិនមានការបោះពុម្ពពិតប្រាកដទេ។")}</p>}

      {/* CSS printer */}
      <div className="relative mt-8 w-full max-w-[380px]" aria-hidden="true">
        <div className="relative z-10 rounded-3xl border border-white/15 bg-gradient-to-b from-[#3a3a3a] to-[#1f1f1f] px-6 pb-5 pt-4 shadow-[0_20px_50px_rgba(0,0,0,0.7)]">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gray-400">Lotus Print</span>
            <span className="flex items-center gap-2">
              <span className="kiosk-led h-2.5 w-2.5 rounded-full bg-red-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-gray-600" />
            </span>
          </div>
          <div className="h-3.5 rounded-full bg-black shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]" />
        </div>
        {/* ticket emerging from the slot; clipped so it appears to come out of the printer */}
        <div className="relative -mt-2 mx-auto h-[300px] w-[88%] overflow-hidden">
          <div key="ticket" className="kiosk-ticket-out absolute inset-x-0 top-0 flex justify-center">
            <div className="w-full max-w-[330px] origin-top">
              <TicketPreview booking={booking} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 w-full max-w-md" role="status" aria-live="polite">
        <div className="mb-2 flex items-center justify-between text-lg font-bold">
          <span>{phase}</span>
          <span>{progress}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label={t("Printing progress", "ដំណើរការបោះពុម្ព")}
          className="h-4 overflow-hidden rounded-full bg-white/10"
        >
          <div className="h-full rounded-full bg-red-600 transition-[width] duration-150" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </section>
  );
}
