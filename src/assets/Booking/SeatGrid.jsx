import React from "react";
import { useLanguage } from "../../context/LanguageContext";
import { SEAT_SIZES } from "./formatConfig";

// Seat map. Seats come straight from the database (rows × seats per row of
// the hall). Free = light gray, taken = dark gray, selected = red.
// An aisle gap is drawn where the price tier changes from Standard.
export default function SeatGrid({ seats, selected, onToggle, size = "md" }) {
  const { t } = useLanguage();
  const sz = SEAT_SIZES[size] || SEAT_SIZES.md;

  const rows = {};
  seats.forEach((s) => (rows[s.seat_row] = rows[s.seat_row] || []).push(s));
  const rowKeys = Object.keys(rows).sort();
  const tierOf = (r) => rows[r][0]?.seat_type || "STANDARD";

  // one price per tier, for the legend
  const tiers = [];
  rowKeys.forEach((r) => {
    const ty = tierOf(r);
    if (!tiers.find((x) => x.type === ty)) tiers.push({ type: ty, price: rows[r][0].price });
  });
  const tierName = (ty) =>
    ty === "VIP" ? "VIP" : ty === "PREMIUM" ? t("Premium", "ពិសេស") : t("Standard", "ធម្មតា");

  return (
    <div>
      <div className="overflow-x-auto pb-2">
        <div className={`w-max mx-auto px-1 sm:px-2 ${sz.rowGap}`}>
          {rowKeys.map((r, i) => {
            const aisle = i > 0 && tierOf(rowKeys[i - 1]) === "STANDARD" && tierOf(r) !== "STANDARD";
            return (
              <div key={r} className={aisle ? "pt-4 sm:pt-5" : ""}>
                <div className={`flex items-center ${sz.gap}`}>
                  <span className="w-3 sm:w-4 text-center text-[10px] text-gray-600">{r}</span>
                  {rows[r]
                    .slice()
                    .sort((a, b) => a.seat_col - b.seat_col)
                    .map((seat) => {
                      const taken = seat.status !== "AVAILABLE";
                      const on = selected.includes(seat.show_seat_id);
                      return (
                        <button
                          key={seat.show_seat_id}
                          type="button"
                          onClick={() => onToggle(seat)}
                          disabled={taken}
                          aria-pressed={on}
                          aria-label={`${t("Row", "ជួរ")} ${seat.seat_row} ${t("seat", "កៅអី")} ${seat.seat_col}, $${seat.price}${
                            taken ? `, ${t("taken", "មានគេកក់")}` : ""
                          }`}
                          title={`${seat.seat_row}${seat.seat_col} · ${tierName(seat.seat_type)} · $${seat.price}`}
                          className={`${sz.box} rounded-[4px] transition-all duration-150 ${
                            taken
                              ? "bg-[#2a2a2a] cursor-not-allowed"
                              : on
                              ? "bg-red-600 shadow-[0_0_12px_rgba(220,38,38,0.6)]"
                              : "bg-[#6b6b6b] hover:bg-[#9a9a9a]"
                          }`}
                        />
                      );
                    })}
                  <span className="w-3 sm:w-4 text-center text-[10px] text-gray-600">{r}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 mt-6 text-[11px] text-gray-400">
        <Key cls="bg-[#6b6b6b]" label={t("Free", "ទំនេរ")} />
        <Key cls="bg-[#2a2a2a]" label={t("Taken", "មានគេកក់")} />
        <Key cls="bg-red-600" label={t("Selected", "បានជ្រើស")} />
        {tiers.length > 1 && <span className="hidden sm:inline text-gray-700">|</span>}
        {tiers.length > 1 &&
          tiers.map((x) => (
            <span key={x.type} className="text-gray-500">
              {tierName(x.type)} <span className="text-gray-300">${x.price}</span>
            </span>
          ))}
      </div>
    </div>
  );
}

const Key = ({ cls, label }) => (
  <span className="flex items-center gap-1.5">
    <span className={`w-3.5 h-3.5 rounded-[3px] ${cls}`} />
    {label}
  </span>
);
