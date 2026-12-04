import React from "react";
import { Trash2, ShoppingBag, ArrowRight, Info } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { money } from "./snackConfig";
import QtyStepper from "./QtyStepper";

// Order summary body — used in the desktop side panel and the mobile sheet.
// `lines` = [{ item, qty }]
function OrderSummary({ lines, subtotal, onAdd, onDecrement, onRemove, onClear, onContinue }) {
  const { t, isKhmer } = useLanguage();
  const count = lines.reduce((a, l) => a + l.qty, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-red-500" />
          {t("Your Order", "ការកម្មង់របស់អ្នក")}
        </h2>
        {count > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-gray-500 hover:text-red-400 transition"
          >
            {t("Clear", "សម្អាត")}
          </button>
        )}
      </div>

      {lines.length === 0 ? (
        <p className="text-sm text-gray-500 py-6 text-center border border-dashed border-white/10 rounded-xl">
          {t("Your snack order is empty.", "ការកម្មង់អាហាររបស់អ្នកនៅទទេ។")}
          <br />
          {t("Add something tasty!", "សូមជ្រើសរើសអ្វីដែលឆ្ងាញ់!")}
        </p>
      ) : (
        <ul className="divide-y divide-white/5 max-h-[45vh] overflow-y-auto pr-1">
          {lines.map(({ item, qty }) => (
            <li key={item.id} className="py-3 flex gap-3 items-center">
              {item.image && (
                <img src={item.image} alt="" className="w-12 h-12 rounded-lg object-cover flex-none" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">
                  {isKhmer && item.nameKm ? item.nameKm : item.name}
                </p>
                <p className="text-xs text-gray-500">
                  {money(item.price)} × {qty} ={" "}
                  <span className="text-red-500">{money(item.price * qty)}</span>
                </p>
                <div className="mt-1.5 flex items-center gap-3">
                  <QtyStepper
                    qty={qty}
                    size="sm"
                    onAdd={() => onAdd(item.id)}
                    onDecrement={() => onDecrement(item.id)}
                  />
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={t("Remove", "ដកចេញ")}
                    className="text-gray-500 hover:text-red-400 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t border-white/10 pt-4 flex items-center justify-between">
        <span className="text-gray-400">{t("Subtotal", "សរុបរង")}</span>
        <span className="text-xl font-bold text-white">{money(subtotal)}</span>
      </div>

      <p className="flex gap-2 text-xs text-gray-500 leading-relaxed">
        <Info className="w-4 h-4 flex-none text-red-500/80" />
        {t(
          "Snacks are paid together with your movie ticket. Continue to choose a showtime — your snacks are added at checkout.",
          "អាហារត្រូវបង់ប្រាក់រួមជាមួយសំបុត្រភាពយន្ត។ សូមបន្តដើម្បីជ្រើសរើសម៉ោងបញ្ចាំង — អាហាររបស់អ្នកនឹងត្រូវបន្ថែមនៅពេលទូទាត់។"
        )}
      </p>

      <button
        type="button"
        onClick={onContinue}
        disabled={!count}
        className="w-full inline-flex items-center justify-center gap-2 bg-red-600 text-white font-semibold rounded-xl py-3 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        {t("Continue — choose a showtime", "បន្ត — ជ្រើសរើសម៉ោងបញ្ចាំង")}
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}

export default OrderSummary;
