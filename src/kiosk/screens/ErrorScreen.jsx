import React from "react";
import { TriangleAlert } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import { BTN_PRIMARY, BTN_SECONDARY } from "../kioskUi";
import { ERROR_CONTENT } from "../errorContent";
import { RESULT, fillShowDate } from "../verifyBooking";

export default function ErrorScreen({ code, booking, onAction }) {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  const content = ERROR_CONTENT[code] ?? ERROR_CONTENT.GENERIC;
  const pick = ([en, km]) => t(en, km);
  const message = code === RESULT.NOT_TODAY && booking ? fillShowDate(pick(content.message), booking) : pick(content.message);
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 sm:px-8 py-10 text-center" role="alert">
      <span className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-red-600 bg-red-600/10" aria-hidden="true">
        <TriangleAlert className="h-12 w-12 text-red-500" />
      </span>
      <h1 ref={headingRef} tabIndex={-1} className="mt-6 text-3xl sm:text-5xl font-extrabold outline-none">
        {pick(content.title)}
      </h1>
      <p className="mt-4 max-w-2xl text-lg sm:text-xl text-gray-300">{message}</p>
      {booking && (
        <p className="mt-3 text-gray-500">
          {t("Ticket code", "លេខកូដសំបុត្រ")}: <span className="font-bold text-gray-300">{booking.reference}</span>
        </p>
      )}
      <div className="mt-10 flex w-full max-w-xl flex-col gap-3 sm:flex-row sm:justify-center">
        {content.actions.map((a) => (
          <button key={a.id} type="button" onClick={() => onAction(a.id)} className={a.primary ? BTN_PRIMARY : BTN_SECONDARY}>
            {pick(a.label)}
          </button>
        ))}
        {!content.actions.some((a) => a.id === "start") && (
          <button type="button" onClick={() => onAction("start")} className={BTN_SECONDARY}>
            {t("Back to start", "ត្រឡប់ទៅដើម")}
          </button>
        )}
      </div>
    </section>
  );
}
