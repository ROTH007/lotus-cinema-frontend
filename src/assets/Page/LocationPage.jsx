import React from "react";
import { Film, MapPin, Clock, ExternalLink, Phone, Loader2 } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { assetUrl } from "../../api/client";
import { useBranches, mapsUrl } from "../Locations/useBranches";

function LocationPage() {
  const { t } = useLanguage();
  const { branches, failed } = useBranches();

  return (
    <section className="bg-[#0D0D0D] text-gray-100 py-16 pt-24 min-h-[60vh]">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-4xl font-bold mb-10 text-red-500">
          {t("Our Locations", "សាខារបស់យើង")}
        </h2>

        {!branches ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-red-500" />
          </div>
        ) : branches.length === 0 ? (
          <div className="bg-[#1A1A1A] border border-white/5 rounded-3xl px-6 py-14 text-center">
            <MapPin className="w-10 h-10 text-red-500/60 mx-auto mb-4" />
            <p className="text-gray-300">
              {failed
                ? t("We couldn't load our locations. Please try again later.", "យើងមិនអាចផ្ទុកសាខាបានទេ។ សូមព្យាយាមម្តងទៀតពេលក្រោយ។")
                : t("Locations are coming soon.", "សាខានឹងមកដល់ឆាប់ៗនេះ។")}
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {branches.map((b) => (
            <article
              key={b.id}
              className="bg-[#1A1A1A] rounded-2xl overflow-hidden border border-red-600/20 flex flex-col"
            >
              {/* Branch photo, or a film icon when the manager has not added one */}
              {b.image ? (
                <img src={assetUrl(b.image)} alt={t(b.name, b.nameKm)} loading="lazy" className="h-44 w-full object-cover border-b border-red-600/20" />
              ) : (
                <div
                  className="h-44 bg-gradient-to-br from-[#1A1A1A] via-[#242424] to-[#0D0D0D] flex items-center justify-center border-b border-red-600/20"
                  aria-hidden="true"
                >
                  <Film className="w-14 h-14 text-red-500/60" />
                </div>
              )}

              <div className="p-6 flex flex-col gap-4 flex-1">
                {/* Branch name */}
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    {t("Branch name", "ឈ្មោះសាខា")}
                  </p>
                  <h3 className="text-xl font-semibold text-white">{t(b.name, b.nameKm)}</h3>
                </div>

                {/* Address */}
                <div className="flex gap-2">
                  <MapPin className="w-4 h-4 mt-1 flex-none text-red-500" />
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">
                      {t("Address", "អាសយដ្ឋាន")}
                    </p>
                    <p className="text-sm text-gray-300">{t(b.address, b.addressKm)}</p>
                  </div>
                </div>

                {/* Opening hours */}
                {b.hours && (
                  <div className="flex gap-2">
                    <Clock className="w-4 h-4 mt-1 flex-none text-red-500" />
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-500">
                        {t("Opening hours", "ម៉ោងបើកដំណើរការ")}
                      </p>
                      <p className="text-sm text-gray-300">{t(b.hours, b.hoursKm)}</p>
                    </div>
                  </div>
                )}

                {/* Phone */}
                {b.phone && (
                  <div className="flex gap-2">
                    <Phone className="w-4 h-4 mt-1 flex-none text-red-500" />
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-500">{t("Phone", "ទូរស័ព្ទ")}</p>
                      <a href={`tel:${b.phone.replace(/[^0-9+]/g, "")}`} className="text-sm text-gray-300 hover:text-white">
                        {b.phone}
                      </a>
                    </div>
                  </div>
                )}

                {/* Map & directions */}
                <a
                  href={mapsUrl(b)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex items-center justify-center gap-2 bg-red-600 text-white font-semibold px-4 py-3 rounded-lg hover:bg-red-700 transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  {t("Open in Google Maps", "ផែនទី និងទិសដៅ")}
                </a>
              </div>
            </article>
          ))}
        </div>
        )}
      </div>
    </section>
  );
}

export default LocationPage;
