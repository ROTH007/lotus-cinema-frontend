import React, { useState } from "react";
import { Plus, Popcorn } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { SIZE_LABELS, money } from "./snackConfig";
import QtyStepper from "./QtyStepper";

// Product card for the snacks grid.
function SnackCard({ item, qty, onAdd, onDecrement }) {
  const { t, isKhmer } = useLanguage();
  const [imgBroken, setImgBroken] = useState(false);
  const size = SIZE_LABELS[item.size];
  const name = isKhmer && item.nameKm ? item.nameKm : item.name;

  return (
    <article
      className={`group bg-[#1A1A1A] rounded-2xl overflow-hidden flex flex-col border transition duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(220,38,38,0.12)] ${
        qty ? "border-red-600/70" : "border-white/5 hover:border-red-600/40"
      }`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#141414]">
        {item.image && !imgBroken ? (
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            onError={() => setImgBroken(true)}
            className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Popcorn className="w-10 h-10 text-red-500/50" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-transparent to-transparent opacity-80" />
        {size && (
          <span className="absolute top-2.5 left-2.5 text-[10px] sm:text-xs font-semibold uppercase tracking-wide bg-black/70 backdrop-blur text-red-500 border border-red-600/40 rounded-full px-2 py-0.5">
            {t(size.en, size.km)}
          </span>
        )}
        {qty > 0 && (
          <span className="absolute top-2.5 right-2.5 text-xs font-bold bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center">
            {qty}
          </span>
        )}
      </div>

      <div className="p-3 sm:p-4 flex flex-col gap-1.5 flex-1">
        <h3 className="text-sm sm:text-base font-semibold text-white leading-snug">{name}</h3>
        {item.description && (
          <p className="text-xs sm:text-sm text-gray-400 line-clamp-2">{item.description}</p>
        )}
        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <span className="text-base sm:text-lg font-bold text-red-500">{money(item.price)}</span>
          {qty ? (
            <QtyStepper qty={qty} onAdd={onAdd} onDecrement={onDecrement} size="sm" />
          ) : (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1 bg-red-600 text-white text-xs sm:text-sm font-semibold rounded-lg px-3 py-2 hover:bg-red-700 active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              {t("Add", "បន្ថែម")}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default SnackCard;
