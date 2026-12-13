// Real flow: the agent opens a print job, the browser prints the ticket (window.print),
// then the result is reported back.
import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import TicketPreview from "../TicketPreview";
import Printing from "./Printing";
import { agentPrint, agentPrintResult } from "../agentClient";

// Loaded only when needed (three.js is large). If it cannot load, the 2D animation plays.
const Kiosk3D = lazy(() => import("./Kiosk3D").catch(() => ({ default: (props) => <Printing real {...props} /> })));

export default function AgentPrinting({ verifyId, booking, onDone, onFail }) {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  const [job, setJob] = useState(null);
  const [confirmed, setConfirmed] = useState(false); // agent reported PRINTED
  const started = useRef(false); // one job per screen, also under StrictMode
  const printed = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    agentPrint(verifyId).then(setJob, (e) => onFail(e.code));
  }, [verifyId, onFail]);

  useEffect(() => {
    if (!job || printed.current) return;
    printed.current = true;
    // a short wait so the ticket and its images are on screen before the dialog opens
    setTimeout(async () => {
      let completed = true;
      try {
        window.print();
      } catch {
        completed = false;
      }
      try {
        const { printStatus } = await agentPrintResult(job.printId, completed);
        if (printStatus === "PRINTED") setConfirmed(true);
        else onFail("UNCERTAIN");
      } catch {
        onFail("UNCERTAIN"); // the outcome is unknown: staff must check, never print again
      }
    }, 800);
  }, [job, onFail]);

  if (confirmed)
    return (
      <Suspense fallback={null}>
        <Kiosk3D booking={job.ticket || booking} onDone={onDone} />
      </Suspense>
    );

  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 sm:px-8 py-8 text-center">
      <h1 ref={headingRef} tabIndex={-1} className="text-3xl sm:text-5xl font-extrabold outline-none">
        {t("Printing your tickets", "កំពុងបោះពុម្ពសំបុត្ររបស់អ្នក")}
      </h1>
      <p className="mt-3 text-lg text-gray-400" role="status">{t("Please wait a moment.", "សូមរង់ចាំបន្តិច។")}</p>
      <div className="kiosk-print-area mt-8 flex w-full justify-center">
        <TicketPreview booking={job?.ticket || booking} />
      </div>
    </section>
  );
}
