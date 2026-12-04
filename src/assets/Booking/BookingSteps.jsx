import React from "react";
import { useLanguage } from "../../context/LanguageContext";

const STEPS = [
  { en: "Choose your place", km: "ជ្រើសកៅអី" },
  { en: "Payment", km: "ការទូទាត់" },
  { en: "Ticket", km: "សំបុត្រ" },
];

// 1 Choose your place · 2 Payment · 3 Ticket
// `active` is 0-based. `onStep(i)` (optional) lets the user go back to an
// earlier step; later steps are never clickable.
export default function BookingSteps({ active = 0, onStep }) {
  const { t } = useLanguage();
  return (
    <ol className="grid grid-cols-3 border-b border-white/10">
      {STEPS.map((s, i) => {
        const on = i === active;
        const canGo = onStep && i < active;
        const Tag = canGo ? "button" : "div";
        return (
          <li key={s.en}>
            <Tag
              {...(canGo ? { type: "button", onClick: () => onStep(i) } : {})}
              aria-current={on ? "step" : undefined}
              className={`relative w-full flex items-center gap-2 sm:gap-3 pb-3 text-left ${
                canGo ? "cursor-pointer group" : ""
              }`}
            >
              <span
                className={`flex-none w-6 h-6 rounded text-xs font-semibold flex items-center justify-center transition ${
                  on ? "bg-red-600 text-white" : "bg-white/10 text-gray-400 group-hover:text-white"
                }`}
              >
                {i + 1}
              </span>
              <span
                className={`text-[10px] sm:text-xs uppercase tracking-wider leading-tight transition ${
                  on ? "text-white font-semibold" : "text-gray-500 group-hover:text-gray-300"
                }`}
              >
                {t(s.en, s.km)}
              </span>
              {on && <span className="absolute left-0 right-4 -bottom-px h-0.5 bg-red-600" />}
            </Tag>
          </li>
        );
      })}
    </ol>
  );
}
