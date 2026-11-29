import React from "react";
import { useLanguage } from "../../context/LanguageContext";

// Placeholder — real cinema locations page comes later.
function LocationPage() {
  const { t } = useLanguage();

  return (
    <section className="bg-gray-900 text-gray-100 py-16 pt-24 min-h-[60vh]">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-4xl font-bold mb-4 text-red-500">
          {t("Locations", "ទីតាំង")}
        </h2>
        <p className="text-gray-400 leading-relaxed">
          {t("Coming soon", "នឹងមកដល់ឆាប់ៗនេះ")}
        </p>
      </div>
    </section>
  );
}

export default LocationPage;
