import React from "react";
import { X } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { ordinal } from "./formatConfig";

// Left column list: one card per picked seat — "F row  7th seat  $8  ✕".
export default function SelectedSeats({ seats, onRemove }) {
  const { t, isKhmer } = useLanguage();

  if (!seats.length)
    return (
      <p className="text-sm text-gray-500 border border-dashed border-white/10 rounded-lg px-4 py-5 text-center">
        {t("Tap seats on the map to pick them.", "ចុចលើកៅអីនៅលើផែនទីដើម្បីជ្រើសរើស។")}
      </p>
    );

  return (
    <ul className="space-y-2.5">
      {seats.map((s) => (
        <li
          key={s.show_seat_id}
          className="flex items-center gap-3 border border-white/10 bg-[#1A1A1A] rounded-lg pl-4 pr-2 py-2.5"
        >
          {isKhmer ? (
            <span className="flex-1 text-sm text-white">
              ជួរ <span className="text-xl font-light">{s.seat_row}</span> · កៅអី{" "}
              <span className="text-xl font-light">{s.seat_col}</span>
            </span>
          ) : (
            <span className="flex-1 flex items-baseline gap-1.5 text-white">
              <span className="text-xl font-light">{s.seat_row}</span>
              <span className="text-xs text-gray-300 mr-2">row</span>
              <span className="text-xl font-light">{s.seat_col}</span>
              <span className="text-[10px] text-gray-300 -ml-1">{ordinal(s.seat_col)}</span>
              <span className="text-xs text-gray-300">seat</span>
            </span>
          )}
          <span className="text-sm text-gray-400">${s.price}</span>
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(s)}
              aria-label={t(`Remove seat ${s.seat_row}${s.seat_col}`, `ដកកៅអី ${s.seat_row}${s.seat_col}`)}
              className="p-1.5 rounded-md text-gray-500 hover:text-white hover:bg-white/10 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
