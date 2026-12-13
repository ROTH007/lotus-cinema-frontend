import React from "react";
import { QrCode, ScanLine, ShieldCheck, Printer } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import { BTN_PRIMARY } from "../kioskUi";

export default function Welcome({ onScan }) {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  const steps = [
    { Icon: ScanLine, title: t("1. Scan", "១. ស្កេន"), text: t("Show your booking QR code to the camera.", "បង្ហាញកូដ QR នៃការកក់របស់អ្នកទៅកាមេរ៉ា។") },
    { Icon: ShieldCheck, title: t("2. Verify", "២. ផ្ទៀងផ្ទាត់"), text: t("We check your booking and payment.", "យើងពិនិត្យការកក់ និងការទូទាត់របស់អ្នក។") },
    { Icon: Printer, title: t("3. Print", "៣. បោះពុម្ព"), text: t("Collect your tickets from the printer.", "យកសំបុត្ររបស់អ្នកពីម៉ាស៊ីនបោះពុម្ព។") },
  ];
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 sm:px-8 py-6 text-center">
      <div className="relative mb-5 flex h-24 w-24 2xl:mb-8 2xl:h-32 2xl:w-32 items-center justify-center" aria-hidden="true">
        <span className="kiosk-pulse-ring absolute inset-0 rounded-full border-2 border-red-600" />
        <span className="relative flex h-20 w-20 2xl:h-28 2xl:w-28 items-center justify-center rounded-full bg-red-600">
          <QrCode className="h-10 w-10 2xl:h-14 2xl:w-14 text-white" />
        </span>
      </div>

      <h1 ref={headingRef} tabIndex={-1} className="text-4xl sm:text-5xl 2xl:text-7xl font-extrabold leading-tight outline-none">
        {t("Welcome to Lotus Cinema", "សូមស្វាគមន៍មកកាន់ Lotus Cinema")}
      </h1>
      <p className="mt-3 max-w-xl 2xl:max-w-3xl text-lg sm:text-2xl 2xl:text-3xl text-gray-300">
        {t("Print your tickets in seconds. Scan the QR code from your booking.", "បោះពុម្ពសំបុត្ររបស់អ្នកក្នុងរយៈពេលប៉ុន្មានវិនាទី។ ស្កេនកូដ QR ពីការកក់របស់អ្នក។")}
      </p>

      <div className="mt-6 2xl:mt-10 flex w-full max-w-xl flex-col gap-4 sm:flex-row sm:justify-center">
        <button type="button" onClick={onScan} className={`${BTN_PRIMARY} sm:min-w-64 text-xl 2xl:min-h-20 2xl:text-3xl`}>
          <QrCode className="h-6 w-6" aria-hidden="true" />
          {t("Scan QR code", "ស្កេនកូដ QR")}
        </button>
      </div>

      <ol className="mt-8 2xl:mt-12 grid w-full max-w-4xl 2xl:max-w-6xl gap-4 sm:grid-cols-3">
        {steps.map((step) => {
          const StepIcon = step.Icon;
          return (
            <li key={step.title} className="rounded-3xl border border-white/10 bg-[#1A1A1A] p-4 2xl:p-6 text-left">
              <StepIcon className="mb-3 h-8 w-8 text-red-500" aria-hidden="true" />
              <p className="text-lg 2xl:text-2xl font-bold">{step.title}</p>
              <p className="mt-1 text-gray-400 2xl:text-xl">{step.text}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
