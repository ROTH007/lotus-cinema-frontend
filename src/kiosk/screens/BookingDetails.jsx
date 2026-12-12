import React from "react";
import { CheckCircle2, Printer, X } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import { BTN_PRIMARY, BTN_SECONDARY, CARD } from "../kioskUi";
import { formatDate } from "../formatDate";
import PosterImage from "../../assets/Page/common/PosterImage";
import { RESULT } from "../verifyBooking";

export default function BookingDetails({ result, onPrint, onCancel }) {
  const { t, isKhmer } = useLanguage();
  const headingRef = useScreenFocus();
  const { booking, code } = result;
  const title = isKhmer && booking.movieTitleKm ? booking.movieTitleKm : booking.movieTitle;
  const rows = [
    [t("Ticket code", "លេខកូដសំបុត្រ"), booking.reference],
    [t("Date", "កាលបរិច្ឆេទ"), formatDate(booking.date, isKhmer)],
    [t("Showtime", "ម៉ោងបញ្ចាំង"), booking.showtime],
    [t("Cinema", "រោងកុន"), booking.cinema],
    [t("Hall", "ក្រុង"), booking.hall],
    [t("Seats", "កៅអី"), booking.seats.join(", ")],
    [t("Tickets", "ចំនួនសំបុត្រ"), String(booking.quantity)],
  ];
  return (
    <section className="mx-auto flex w-full max-w-5xl 2xl:max-w-7xl flex-1 flex-col justify-center px-4 sm:px-8 py-8">
      <h1 ref={headingRef} tabIndex={-1} className="mb-6 text-3xl sm:text-5xl font-extrabold outline-none">
        {t("Your booking", "ការកក់របស់អ្នក")}
      </h1>

      <div className={`${CARD} flex flex-col gap-6 p-5 sm:flex-row sm:p-8`}>
        <PosterImage src={booking.poster} alt={title} className="mx-auto h-64 w-44 flex-none rounded-2xl object-cover sm:mx-0 sm:h-80 sm:w-56 2xl:h-[26rem] 2xl:w-72 bg-black" />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl sm:text-4xl 2xl:text-6xl font-extrabold leading-tight">{title}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-white">
              <CheckCircle2 className="h-4 w-4 text-red-500" aria-hidden="true" />
              {t("Payment:", "ការទូទាត់៖")} {t("Paid", "បានបង់")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-white">
              <CheckCircle2 className="h-4 w-4 text-red-500" aria-hidden="true" />
              {t("Tickets:", "សំបុត្រ៖")} {t("Ready to print", "រួចរាល់សម្រាប់បោះពុម្ព")}
            </span>
          </div>
          <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {rows.map(([label, value]) => (
              <div key={label} className="border-b border-white/10 pb-2">
                <dt className="text-xs 2xl:text-base uppercase tracking-wider text-gray-500">{label}</dt>
                <dd className="text-lg 2xl:text-3xl leading-normal font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className={BTN_SECONDARY}>
          <X className="h-5 w-5" aria-hidden="true" />
          {t("Cancel", "បោះបង់")}
        </button>
        {/* Only a verified, paid, ready booking can be printed */}
        {code === RESULT.VALID && (
          <button type="button" onClick={onPrint} className={`${BTN_PRIMARY} sm:min-w-64 text-xl`}>
            <Printer className="h-6 w-6" aria-hidden="true" />
            {t("Continue to Print", "បន្តទៅការបោះពុម្ព")}
          </button>
        )}
      </div>
    </section>
  );
}
