import React, { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

// Promo popup on the homepage: the FIRST banner the manager chose in
// Manager → Banner. Opens 3 s after the homepage appears, once per browser
// session (sessionStorage). Nothing is shown when the manager hasn't chosen
// any banner (the automatic fallback list doesn't count).

const SEEN_KEY = "lotus_promo_popup_seen";
export const POPUP_DELAY_MS = 3000;

// If sessionStorage is blocked, remember "seen" in memory instead, so the
// popup still doesn't come back when moving between pages.
let seenInMemory = false;

function wasSeen() {
  if (seenInMemory) return true;
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  seenInMemory = true;
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* storage blocked: the in-memory flag covers this page load */
  }
}

// movie: { id, title, titleKm, banner, poster } or null.
// ready: true once the homepage (not its loading screen) is on screen.
export default function PromoPopup({ movie, ready }) {
  const { t, isKhmer } = useLanguage();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const closeRef = useRef(null);
  const linkRef = useRef(null);
  const returnFocusRef = useRef(null);

  // 3-second timer, started when the homepage appears. Leaving the
  // homepage before it fires cancels it and nothing is marked as seen.
  useEffect(() => {
    if (!ready || !movie || wasSeen()) return;
    const timer = setTimeout(() => {
      markSeen();
      setOpen(true);
    }, POPUP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready, movie]);

  // While open: focus moves in, Escape closes, Tab stays inside,
  // page scroll is locked. On close, focus goes back where it was.
  useEffect(() => {
    if (!open) return;
    returnFocusRef.current = document.activeElement;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === "Tab") {
        const items = [closeRef.current, linkRef.current].filter(Boolean);
        const i = items.indexOf(document.activeElement);
        e.preventDefault();
        const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length;
        items[next]?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      const back = returnFocusRef.current;
      if (back && document.contains(back) && typeof back.focus === "function") back.focus();
    };
  }, [open]);

  if (!open || !movie) return null;
  const title = isKhmer && movie.titleKm ? movie.titleKm : movie.title;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm motion-safe:animate-[promoFade_200ms_ease-out]"
      onMouseDown={(e) => {
        // click on the backdrop only; preventDefault stops the browser from
        // moving focus to <body> after we've sent it back to the page
        if (e.target === e.currentTarget) {
          e.preventDefault();
          setOpen(false);
        }
      }}
      data-testid="promo-backdrop"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-3xl bg-[#0D0D0D] border border-[#1A1A1A] rounded-2xl shadow-[0_30px_80px_rgba(0,0,0,0.7)] motion-safe:animate-[promoPop_220ms_ease-out]"
      >
        <h2 id={titleId} className="sr-only">
          {t("Featured movie", "ភាពយន្តពិសេស")}: {title}
        </h2>

        <Link
          ref={linkRef}
          to={`/Detail/${movie.id}`}
          onClick={() => setOpen(false)}
          className="block rounded-2xl overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
        >
          <img
            src={movie.banner || movie.poster}
            alt={title}
            className="block w-full h-auto max-h-[80vh] object-contain bg-[#0D0D0D]"
          />
        </Link>

        <button
          ref={closeRef}
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t("Close", "បិទ")}
          className="absolute -top-3 -right-3 sm:-top-4 sm:-right-4 w-10 h-10 rounded-full bg-[#1A1A1A] border border-white/15 text-white flex items-center justify-center shadow-lg transition hover:bg-[#dc2626] hover:border-[#dc2626] focus:outline-none focus-visible:bg-[#dc2626] focus-visible:border-[#dc2626]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <style>{`
        @keyframes promoFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes promoPop { from { opacity: 0; transform: scale(.96) } to { opacity: 1; transform: scale(1) } }
      `}</style>
    </div>
  );
}
