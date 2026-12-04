import React from "react";
import { useLanguage } from "../../context/LanguageContext";

// The cinema screen drawn above the seats: a light trapezoid with a soft
// light beam falling toward the seats. The shape depends on the format.
//   standard — normal screen (2D, 3D, 4DX, VIP)
//   imax     — wider and taller screen, brighter beam
//   screenx  — centre screen plus two angled side panels with a side glow
export default function ScreenShape({ variant = "standard", id = "scr" }) {
  const { t } = useLanguage();
  const imax = variant === "imax";
  const screenx = variant === "screenx";

  const wrap = imax ? "max-w-[640px]" : screenx ? "max-w-[620px]" : "max-w-[460px]";
  const beam = imax ? 0.17 : 0.11;

  return (
    <div className={`relative mx-auto w-full ${wrap}`} aria-hidden="true">
      <svg viewBox="0 0 600 150" className="w-full h-auto block" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d9d9d9" />
            <stop offset="100%" stopColor="#8f8f8f" />
          </linearGradient>
          <linearGradient id={`${id}-side`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a8a8a8" />
            <stop offset="100%" stopColor="#5a5a5a" />
          </linearGradient>
          <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={beam} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${id}-glow`}>
            <stop offset="0%" stopColor="#dc2626" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
          </radialGradient>
        </defs>

        {screenx && (
          <>
            {/* side glow */}
            <ellipse cx="55" cy="60" rx="70" ry="55" fill={`url(#${id}-glow)`} />
            <ellipse cx="545" cy="60" rx="70" ry="55" fill={`url(#${id}-glow)`} />
            {/* side panels, angled toward the audience */}
            <polygon points="22,46 138,12 158,46 62,76" fill={`url(#${id}-side)`} opacity="0.85" />
            <polygon points="578,46 462,12 442,46 538,76" fill={`url(#${id}-side)`} opacity="0.85" />
          </>
        )}

        {/* light beam */}
        {imax ? (
          <polygon points="58,60 542,60 600,150 0,150" fill={`url(#${id}-beam)`} />
        ) : screenx ? (
          <polygon points="170,46 430,46 560,150 40,150" fill={`url(#${id}-beam)`} />
        ) : (
          <polygon points="120,46 480,46 590,150 10,150" fill={`url(#${id}-beam)`} />
        )}

        {/* screen face */}
        {imax ? (
          <polygon points="18,4 582,4 548,60 52,60" fill={`url(#${id}-face)`} />
        ) : screenx ? (
          <polygon points="148,10 452,10 432,46 168,46" fill={`url(#${id}-face)`} />
        ) : (
          <polygon points="88,10 512,10 482,46 118,46" fill={`url(#${id}-face)`} />
        )}
      </svg>
      <p className={`absolute left-0 right-0 ${imax ? "top-[44%]" : "top-[34%]"} text-center text-[9px] sm:text-[10px] tracking-[0.45em] text-white/40`}>
        {t("SCREEN", "អេក្រង់")}
      </p>
    </div>
  );
}
