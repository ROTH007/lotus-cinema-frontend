import React from "react";
import { Loader2 } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";

export default function Verifying() {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center" role="status" aria-live="polite">
      <Loader2 className="h-20 w-20 animate-spin text-red-500" aria-hidden="true" />
      <h1 ref={headingRef} tabIndex={-1} className="mt-8 text-3xl sm:text-5xl font-extrabold outline-none">
        {t("Verifying your booking…", "កំពុងផ្ទៀងផ្ទាត់ការកក់របស់អ្នក…")}
      </h1>
      <p className="mt-3 text-lg text-gray-400">{t("Please wait a moment.", "សូមរង់ចាំបន្តិច។")}</p>
    </section>
  );
}
