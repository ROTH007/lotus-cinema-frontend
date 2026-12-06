import React from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Star } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import CopyCodeButton from "./CopyCodeButton";
import { OfferArt, SampleBadge, Terms, NOW_SHOWING_LINK } from "./OfferCard";
import { formatDate } from "./offerUtils";

// One large card at the top: image on the left, text + code on the right
// (stacked on phones).
export default function FeaturedOffer({ offer }) {
  const { t, isKhmer } = useLanguage();
  return (
    <article className="grid md:grid-cols-2 bg-[#1A1A1A] border border-red-600/30 rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
      <div className="relative aspect-[16/9] md:aspect-auto md:min-h-[300px]">
        <OfferArt offer={offer} />
      </div>
      <div className="flex flex-col gap-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-red-500">
            <Star className="w-3.5 h-3.5 fill-red-500" />
            {t("Featured offer", "ការផ្តល់ជូនពិសេស")}
          </span>
          {offer.sample && <SampleBadge />}
        </div>
        <div>
          {!offer.sample && <p className="text-4xl sm:text-5xl font-extrabold text-white mb-2">{offer.discount}</p>}
          <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">{t(offer.title, offer.titleKm)}</h2>
        </div>
        <p className="text-gray-400">{t(offer.description, offer.descriptionKm)}</p>
        <p className="flex items-center gap-1.5 text-sm text-gray-500">
          <CalendarDays className="w-4 h-4" />
          {t("Valid until", "មានសុពលភាពរហូតដល់")} {formatDate(offer.end, isKhmer)}
        </p>
        <div className="mt-auto space-y-4">
          {offer.code && (
            <div className="flex flex-wrap items-center gap-3">
              <CopyCodeButton code={offer.code} size="lg" />
              <Link
                to={NOW_SHOWING_LINK}
                className="inline-flex items-center justify-center bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg px-6 py-3 transition shadow-[0_8px_30px_rgba(220,38,38,0.25)]"
              >
                {t("Book now", "កក់ឥឡូវ")}
              </Link>
            </div>
          )}
          <Terms offer={offer} />
        </div>
      </div>
    </article>
  );
}
