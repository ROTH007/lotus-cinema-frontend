import React, { useEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

// Promo code chip with a Copy button.
// Copies with the Clipboard API; if that is blocked, falls back to
// execCommand("copy"); if that also fails, the code text is selected so the
// person can copy it by hand. Shows "Copied" for 2 seconds (announced to
// screen readers).
export default function CopyCodeButton({ code, size = "md" }) {
  const { t } = useLanguage();
  const [state, setState] = useState("idle"); // idle | copied | manual
  const codeRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = (s) => {
    setState(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };

  const selectCode = () => {
    const el = codeRef.current;
    if (!el) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  };

  const legacyCopy = () => {
    try {
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        return flash("copied");
      }
    } catch {
      /* fall through */
    }
    if (legacyCopy()) return flash("copied");
    selectCode();
    flash("manual");
  };

  const big = size === "lg";

  return (
    <div className="flex items-stretch">
      <span
        ref={codeRef}
        className={`flex items-center font-mono font-bold tracking-widest text-white border border-dashed border-red-600/60 bg-red-600/10 rounded-l-lg select-all ${
          big ? "px-4 py-2.5 text-lg" : "px-3 py-2 text-sm"
        }`}
      >
        {code}
      </span>
      <button
        type="button"
        onClick={copy}
        aria-label={t(`Copy code ${code}`, `ចម្លងកូដ ${code}`)}
        className={`inline-flex items-center gap-1.5 rounded-r-lg font-semibold transition ${
          state === "copied" ? "bg-white text-[#0D0D0D]" : "bg-[#262626] text-white hover:bg-[#333]"
        } ${big ? "px-4 text-sm" : "px-3 text-xs"}`}
      >
        {state === "copied" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        {state === "copied"
          ? t("Copied", "បានចម្លង")
          : state === "manual"
          ? t("Press Ctrl+C", "ចុច Ctrl+C")
          : t("Copy", "ចម្លង")}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? t(`Code ${code} copied`, `បានចម្លងកូដ ${code}`) : ""}
      </span>
    </div>
  );
}
