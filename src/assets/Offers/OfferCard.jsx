import React, { useId, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket, Popcorn, Gift, CalendarDays, ChevronDown } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { assetUrl } from "../../api/client";
import CopyCodeButton from "./CopyCodeButton";
import { formatDate } from "./offerUtils";

export const NOW_SHOWING_LINK = "/#now-showing";

const ICONS = { tickets: Ticket, snacks: Popcorn, combos: Gift };

// Banner image, or a dark placeholder with the category icon and discount.
export function OfferArt({ offer, className = "" }) {
  const [broken, setBroken] = useState(false);
  const Icon = ICONS[offer.category] || Gift;
  if (offer.image && !broken)
    return (
      <img
        src={assetUrl(offer.image)}
        alt=""
        onError={() => setBroken(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[radial-gradient(ellipse_at_top_left,rgba(220,38,38,0.28),transparent_60%),linear-gradient(135deg,#1f1f1f,#0D0D0D)] ${className}`}
      aria-hidden="true"
    >
      <Icon className="absolute -right-4 -bottom-4 w-32 h-32 text-white/[0.05]" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        <Icon className="w-8 h-8 text-red-500/80" />
        {offer.discount && <span className="font-extrabold tracking-wider text-white text-2xl">{offer.discount}</span>}
      </div>
    </div>
  );
}

export function Terms({ offer }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!offer.terms) return null;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white underline underline-offset-2 transition"
      >
        {t("Terms apply", "មានលក្ខខណ្ឌ")}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <p id={id} className="mt-2 text-xs text-gray-400 leading-relaxed">
          {t(offer.terms, offer.termsKm)}
        </p>
      )}
    </div>
  );
}

export default function OfferCard({ offer }) {
  const { t, isKhmer } = useLanguage();
  return (
    <article className="group flex flex-col bg-[#1A1A1A] border border-white/5 rounded-2xl overflow-hidden hover:border-red-600/40 transition">
      <div className="relative aspect-[16/9]">
        <OfferArt offer={offer} />
        {offer.discount && (
          <span className="absolute top-3 left-3 bg-red-600 text-white text-[11px] font-bold rounded px-2 py-1">
            {offer.discount}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 p-5 flex-1">
        <h3 className="text-lg font-bold text-white leading-snug">{t(offer.title, offer.titleKm)}</h3>
        <p className="text-sm text-gray-400 line-clamp-1" title={t(offer.description, offer.descriptionKm)}>
          {t(offer.description, offer.descriptionKm)}
        </p>
        {offer.end && (
          <p className="flex items-center gap-1.5 text-xs text-gray-500">
            <CalendarDays className="w-3.5 h-3.5" />
            {t("Valid until", "មានសុពលភាពរហូតដល់")} {formatDate(offer.end, isKhmer)}
          </p>
        )}

        <div className="mt-auto pt-2 space-y-3">
          {offer.code ? (
            <div className="flex flex-wrap items-center gap-3">
              <CopyCodeButton code={offer.code} />
              <Link
                to={NOW_SHOWING_LINK}
                className="inline-flex items-center justify-center bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg px-4 py-2 transition"
              >
                {t("Book now", "កក់ឥឡូវ")}
              </Link>
            </div>
          ) : offer.hasCoupon ? (
            <p className="text-xs text-gray-500 border border-dashed border-white/10 rounded-lg px-3 py-2">
              {t("This code isn't available right now.", "កូដនេះមិនអាចប្រើបានពេលនេះទេ។")}
            </p>
          ) : null}
          <Terms offer={offer} />
        </div>
      </div>
    </article>
  );
}
