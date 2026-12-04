import React from "react";
import { Minus, Plus } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { MAX_QTY } from "./snackCart";

// Compact − qty + control in the brand red.
function QtyStepper({ qty, onAdd, onDecrement, size = "md" }) {
  const { t } = useLanguage();
  const box = size === "sm" ? "w-7 h-7" : "w-9 h-9";
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onDecrement}
        aria-label={t("Decrease quantity", "បន្ថយចំនួន")}
        className={`${box} rounded-lg bg-[#262626] hover:bg-[#333] text-white flex items-center justify-center transition`}
      >
        <Minus className="w-4 h-4" />
      </button>
      <span className="min-w-6 text-center font-semibold text-white tabular-nums">{qty}</span>
      <button
        type="button"
        onClick={onAdd}
        disabled={qty >= MAX_QTY}
        aria-label={t("Increase quantity", "បង្កើនចំនួន")}
        className={`${box} rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white flex items-center justify-center transition`}
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

export default QtyStepper;
