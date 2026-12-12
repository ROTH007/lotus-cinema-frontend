// A printed-ticket look-alike (black on white) with the booking details and a QR code.
import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { useLanguage } from "../context/LanguageContext";
import PosterImage from "../assets/Page/common/PosterImage";
import { formatDate } from "./formatDate";

export default function TicketPreview({ booking, compact = false }) {
  const { t, isKhmer } = useLanguage();
  const title = isKhmer && booking.movieTitleKm ? booking.movieTitleKm : booking.movieTitle;
  const row = (label, value) => (
    <div className="min-w-0">
      <dt className="text-[10px] uppercase tracking-wider text-gray-500">{label}</dt>
      <dd className="text-sm font-bold text-black truncate">{value}</dd>
    </div>
  );
  return (
    <article
      aria-label={t("Ticket preview", "ការមើលសំបុត្រជាមុន")}
      className="w-full max-w-[330px] overflow-hidden rounded-xl bg-white text-black shadow-2xl"
    >
      <div className="flex items-center justify-between bg-red-600 px-4 py-2 text-white">
        <span className="text-sm font-extrabold tracking-wide">LOTUS CINEMA</span>
        <span className="text-[11px] font-semibold uppercase tracking-widest">{t("Admit", "សំបុត្រ")} {booking.quantity}</span>
      </div>

      <div className="flex gap-3 p-4">
        {!compact && (
          <PosterImage src={booking.poster} alt="" className="h-28 w-[76px] flex-none rounded-md object-cover bg-gray-200" />
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-extrabold leading-tight line-clamp-2">{title}</h3>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
            {row(t("Date", "កាលបរិច្ឆេទ"), formatDate(booking.date, isKhmer))}
            {row(t("Time", "ម៉ោង"), booking.showtime)}
            {row(t("Hall", "ក្រុង"), booking.hall)}
            {row(t("Seats", "កៅអី"), booking.seats.join(", "))}
          </dl>
        </div>
      </div>

      <div className="relative mx-3 border-t-2 border-dashed border-gray-300" aria-hidden="true">
        <span className="absolute -left-6 -top-3 h-6 w-6 rounded-full bg-black" />
        <span className="absolute -right-6 -top-3 h-6 w-6 rounded-full bg-black" />
      </div>

      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-gray-500">{t("Ticket code", "លេខកូដសំបុត្រ")}</p>
          <p className="text-base font-extrabold tracking-wider">{booking.reference}</p>
          <p className="mt-1 text-[10px] text-gray-500 truncate">{booking.cinema}</p>
        </div>
        <QRCodeSVG value={`LOTUS-TICKET:${booking.reference}`} size={compact ? 64 : 76} level="M" aria-label="Ticket QR code" role="img" />
      </div>
    </article>
  );
}
