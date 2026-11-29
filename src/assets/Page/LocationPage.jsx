import React from "react";
import { Film, MapPin, Clock, ExternalLink } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

// Placeholder branches — SAMPLE DATA ONLY, not real locations.
// Replace with real branch data (or an API call) later.
const BRANCHES = [
  {
    id: "a",
    name: "Lotus Cinema – Branch A",
    nameKm: "Lotus Cinema – សាខា A",
    address: "Sample Street 1, Daun Penh, Phnom Penh (sample)",
    addressKm: "ផ្លូវគំរូ ១ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ (គំរូ)",
    hours: "Sample: 09:00 – 23:00 (sample data)",
    hoursKm: "គំរូ៖ ០៩:០០ – ២៣:០០ (ទិន្នន័យគំរូ)",
  },
  {
    id: "b",
    name: "Lotus Cinema – Branch B",
    nameKm: "Lotus Cinema – សាខា B",
    address: "Sample Street 2, Toul Kork, Phnom Penh (sample)",
    addressKm: "ផ្លូវគំរូ ២ ខណ្ឌទួលគោក រាជធានីភ្នំពេញ (គំរូ)",
    hours: "Sample: 10:00 – 22:00 (sample data)",
    hoursKm: "គំរូ៖ ១០:០០ – ២២:០០ (ទិន្នន័យគំរូ)",
  },
  {
    id: "c",
    name: "Lotus Cinema – Branch C",
    nameKm: "Lotus Cinema – សាខា C",
    address: "Sample Street 3, Siem Reap City, Siem Reap (sample)",
    addressKm: "ផ្លូវគំរូ ៣ ក្រុងសៀមរាប ខេត្តសៀមរាប (គំរូ)",
    hours: "Sample: 09:30 – 23:30 (sample data)",
    hoursKm: "គំរូ៖ ០៩:៣០ – ២៣:៣០ (ទិន្នន័យគំរូ)",
  },
];

// Google Maps search URL for a branch (English name + address).
const mapsUrl = (b) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${b.name}, ${b.address}`
  )}`;

function LocationPage() {
  const { t } = useLanguage();

  return (
    <section className="bg-[#0D0D0D] text-gray-100 py-16 pt-24 min-h-[60vh]">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-4xl font-bold mb-10 text-[#D4AF37]">
          {t("Our Locations", "សាខារបស់យើង")}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {BRANCHES.map((b) => (
            <article
              key={b.id}
              className="bg-[#1A1A1A] rounded-2xl overflow-hidden border border-[#D4AF37]/20 flex flex-col"
            >
              {/* Branch photo — placeholder block, no external image */}
              <div
                className="h-44 bg-gradient-to-br from-[#1A1A1A] via-[#242424] to-[#0D0D0D] flex items-center justify-center border-b border-[#D4AF37]/20"
                role="img"
                aria-label={t("Branch photo placeholder", "រូបភាពសាខា (គំរូ)")}
              >
                <Film className="w-14 h-14 text-[#D4AF37]/60" />
              </div>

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
                  <MapPin className="w-4 h-4 mt-1 flex-none text-[#D4AF37]" />
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">
                      {t("Address", "អាសយដ្ឋាន")}
                    </p>
                    <p className="text-sm text-gray-300">{t(b.address, b.addressKm)}</p>
                  </div>
                </div>

                {/* Opening hours */}
                <div className="flex gap-2">
                  <Clock className="w-4 h-4 mt-1 flex-none text-[#D4AF37]" />
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">
                      {t("Opening hours", "ម៉ោងបើកដំណើរការ")}
                    </p>
                    <p className="text-sm text-gray-300">{t(b.hours, b.hoursKm)}</p>
                  </div>
                </div>

                {/* Map & directions */}
                <a
                  href={mapsUrl(b)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex items-center justify-center gap-2 bg-[#D4AF37] text-[#0D0D0D] font-semibold px-4 py-3 rounded-lg hover:brightness-110 transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  {t("Open in Google Maps", "ផែនទី និងទិសដៅ")}
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default LocationPage;
