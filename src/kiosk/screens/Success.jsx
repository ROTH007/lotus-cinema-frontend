import React from "react";
import { Check } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import { BTN_PRIMARY } from "../kioskUi";
import TicketPreview from "../TicketPreview";

export default function Success({ booking, onDone }) {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 sm:px-8 py-10 text-center">
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-red-600" aria-hidden="true">
        <Check className="h-14 w-14 text-white" strokeWidth={3} />
      </span>
      <h1 ref={headingRef} tabIndex={-1} className="mt-6 text-4xl sm:text-6xl font-extrabold outline-none">
        {t("Your tickets are ready!", "សំបុត្ររបស់អ្នករួចរាល់ហើយ!")}
      </h1>
      <p className="mt-3 max-w-xl text-lg sm:text-2xl text-gray-300" role="status">
        {t("Please take your tickets from the printer. Enjoy the movie!", "សូមយកសំបុត្ររបស់អ្នកពីម៉ាស៊ីនបោះពុម្ព។ សូមរីករាយជាមួយភាពយន្ត!")}
      </p>
      <div className="mt-8 flex justify-center">
        <TicketPreview booking={booking} compact />
      </div>
      <button type="button" onClick={onDone} className={`${BTN_PRIMARY} mt-10 min-w-56 text-xl`}>
        {t("Done", "រួចរាល់")}
      </button>
    </section>
  );
}
