// Homepage sections below "Now Showing": Coming Soon and Locations.
// (Snacks & Combos and Why Choose Lotus Cinema were removed.)
// Dark + red identity.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  ExternalLink,
  Film,
  MapPin,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { MoviesAPI } from "../../api/client";
import PosterImage from "./common/PosterImage";
import { useBranches, mapsUrl } from "../Locations/useBranches";

// Same centered container as the banner and NowShowing, so everything lines up.
const CONTAINER = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8";

function SectionHeader({ title, subtitle, to, linkLabel }) {
  return (
    <div className="flex flex-col items-center text-center mb-8">
      <h2 className="text-2xl sm:text-3xl font-extrabold text-white">{title}</h2>
      <span className="mt-3 h-1 w-12 rounded-full bg-red-600" />
      {subtitle && <p className="text-sm text-gray-400 mt-3 max-w-md">{subtitle}</p>}
      {to && (
        <Link
          to={to}
          className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-red-500 hover:text-red-400 transition"
        >
          {linkLabel}
          <ArrowRight className="w-4 h-4" />
        </Link>
      )}
    </div>
  );
}

/* ---------------- Coming Soon ---------------- */
export function ComingSoonSection() {
  const { t, isKhmer } = useLanguage();
  const [movies, setMovies] = useState(null);

  useEffect(() => {
    MoviesAPI.list({ status: "COMING_SOON" })
      .then((all) => setMovies(all.filter((m) => m.poster)))
      .catch(() => setMovies([]));
  }, []);

  if (movies && movies.length === 0) return null; // nothing announced — hide the section

  return (
    <section className="py-12">
      <div className={CONTAINER}>
        <SectionHeader
          title={t("Coming Soon", "នឹងមកដល់")}
          subtitle={t("Upcoming releases at Lotus Cinema.", "ភាពយន្តថ្មីៗដែលនឹងបញ្ចាំងនៅ Lotus Cinema។")}
        />
        {!movies ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-xl bg-[#1A1A1A] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {movies.slice(0, 10).map((m) => (
              <Link
                key={m.id}
                to={`/Detail/${m.id}`}
                className="group rounded-xl overflow-hidden bg-[#1A1A1A] border border-white/5 hover:border-red-600/60 shadow-lg shadow-black/30 transition-all duration-300 hover:-translate-y-1"
              >
                <div className="relative aspect-[2/3] overflow-hidden">
                  <PosterImage
                    src={m.poster}
                    alt={isKhmer && m.titleKm ? m.titleKm : m.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded">
                    {t("COMING SOON", "នឹងមកដល់")}
                  </span>
                </div>
                <div className="p-3">
                  <h3 className="text-sm font-bold line-clamp-2 text-white group-hover:text-red-500 transition">
                    {isKhmer && m.titleKm ? m.titleKm : m.title}
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
                    <CalendarDays className="w-3 h-3" />
                    {m.releaseDate || m.releaseYear || t("Date to be announced", "នឹងប្រកាសកាលបរិច្ឆេទ")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- Our Cinema Locations ---------------- */
export function LocationsSection() {
  const { t } = useLanguage();
  const { branches } = useBranches();
  // nothing to show (none switched on, or still loading): leave the section out
  if (!branches || branches.length === 0) return null;
  return (
    <section className="py-12 pb-16">
      <div className={CONTAINER}>
        <SectionHeader
          title={t("Our Cinema Locations", "សាខារបស់យើង")}
          subtitle={t("Find a Lotus Cinema near you.", "ស្វែងរក Lotus Cinema ដែលនៅជិតអ្នក។")}
          to="/locations"
          linkLabel={t("All locations", "សាខាទាំងអស់")}
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {branches.map((b) => (
            <div
              key={b.id}
              className="bg-[#1A1A1A] rounded-2xl border border-red-600/20 p-5 flex flex-col gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-red-600/15 text-red-500 flex items-center justify-center flex-none">
                  <Film className="w-5 h-5" />
                </span>
                <h3 className="font-semibold text-white">{t(b.name, b.nameKm)}</h3>
              </div>
              <p className="text-sm text-gray-400 flex gap-2">
                <MapPin className="w-4 h-4 mt-0.5 flex-none text-red-500" />
                {t(b.address, b.addressKm)}
              </p>
              {b.hours && (
                <p className="text-sm text-gray-400 flex gap-2">
                  <Clock className="w-4 h-4 mt-0.5 flex-none text-red-500" />
                  {t(b.hours, b.hoursKm)}
                </p>
              )}
              <a
                href={mapsUrl(b)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-red-500 hover:text-red-400 transition"
              >
                <ExternalLink className="w-4 h-4" />
                {t("Open in Google Maps", "ផែនទី និងទិសដៅ")}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}