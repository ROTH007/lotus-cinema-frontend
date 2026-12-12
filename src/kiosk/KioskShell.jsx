// Full-screen frame: logo + title, step indicator, language switch, "Start over".
import React from "react";
import { RotateCcw, Languages } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { FOCUS } from "./kioskUi";

const STEPS = [
  { en: "Scan", km: "ស្កេន" },
  { en: "Verify", km: "ផ្ទៀងផ្ទាត់" },
  { en: "Print", km: "បោះពុម្ព" },
];

export default function KioskShell({ step, onStartOver, showStartOver, children }) {
  const { t, toggleLanguage, isKhmer } = useLanguage();
  return (
    <div className="min-h-[100dvh] bg-black text-white flex flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 sm:px-8 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <img src="/videos/logo.png" alt="Lotus Cinema" className="h-12 w-12 sm:h-14 sm:w-14 object-contain flex-none" />
          <div className="min-w-0">
            <p className="text-lg sm:text-2xl font-extrabold leading-tight truncate">
              Lotus<span className="text-red-500">Cinema</span>
            </p>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.2em] text-gray-400 truncate">
              {t("Smart Ticket Kiosk", "ម៉ាស៊ីនសំបុត្រឆ្លាតវៃ")}
            </p>
          </div>
        </div>

        {step > 0 && (
          <ol className="hidden md:flex items-center gap-2" aria-label={t("Progress", "ដំណើរការ")}>
            {STEPS.map((s, i) => {
              const n = i + 1;
              const state = n < step ? "done" : n === step ? "current" : "todo";
              return (
                <li key={s.en} aria-current={state === "current" ? "step" : undefined} className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                      state === "todo" ? "border border-white/25 text-gray-500" : "bg-red-600 text-white"
                    }`}
                  >
                    {n}
                  </span>
                  <span className={`text-sm font-semibold ${state === "todo" ? "text-gray-500" : "text-white"}`}>
                    {t(s.en, s.km)}
                  </span>
                  {n < STEPS.length && <span className="mx-1 h-px w-8 bg-white/20" aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        )}

        <div className="flex items-center gap-2 flex-none">
          {showStartOver && (
            <button
              type="button"
              onClick={onStartOver}
              className={`inline-flex items-center gap-2 rounded-xl border border-white/25 px-3 sm:px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 ${FOCUS}`}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t("Start over", "ចាប់ផ្តើមថ្មី")}</span>
              <span className="sm:hidden sr-only">{t("Start over", "ចាប់ផ្តើមថ្មី")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t("Switch language to Khmer", "ប្តូរភាសាទៅអង់គ្លេស")}
            className={`inline-flex items-center gap-2 rounded-xl border border-white/25 px-3 sm:px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 ${FOCUS}`}
          >
            <Languages className="h-4 w-4" aria-hidden="true" />
            {isKhmer ? "EN" : "KM"}
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}
