import React, { useState } from "react";
import { Check, Popcorn, ShoppingBag } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { comboContents, money } from "./snackConfig";
import QtyStepper from "./QtyStepper";

// Larger feature card for combo deals.
function ComboCard({ item, qty, onAdd, onDecrement }) {
  const { t, isKhmer } = useLanguage();
  const [imgBroken, setImgBroken] = useState(false);
  const name = isKhmer && item.nameKm ? item.nameKm : item.name;
  const contents = comboContents(item.description);

  return (
    <article
      className={`group relative bg-[#1A1A1A] rounded-3xl overflow-hidden border flex flex-col transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(220,38,38,0.15)] ${
        qty ? "border-red-600" : "border-red-600/25 hover:border-red-600/60"
      }`}
    >
      <div className="relative h-44 sm:h-52 overflow-hidden bg-[#141414]">
        {item.image && !imgBroken ? (
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            onError={() => setImgBroken(true)}
            className="w-full h-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Popcorn className="w-12 h-12 text-red-500/50" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-[#1A1A1A]/30 to-transparent" />
        <span className="absolute top-3 left-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white bg-red-600 rounded-full px-3 py-1">
          {t("Combo", "ឈុត")}
        </span>
        <h3 className="absolute bottom-3 left-4 right-4 text-xl sm:text-2xl font-bold text-white drop-shadow">
          {name}
        </h3>
      </div>

      <div className="p-4 sm:p-5 flex flex-col gap-4 flex-1">
        {contents.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">
              {t("Includes", "រួមមាន")}
            </p>
            <ul className="space-y-1.5">
              {contents.map((c) => (
                <li key={c} className="flex items-start gap-2 text-sm text-gray-300">
                  <Check className="w-4 h-4 mt-0.5 flex-none text-red-500" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3">
          <span className="text-2xl font-bold text-red-500">{money(item.price)}</span>
          {qty ? (
            <QtyStepper qty={qty} onAdd={onAdd} onDecrement={onDecrement} />
          ) : (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-2 bg-red-600 text-white font-semibold rounded-xl px-4 py-2.5 hover:bg-red-700 active:scale-95 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              {t("Add to Cart", "ដាក់ចូលកន្ត្រក")}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default ComboCard;
