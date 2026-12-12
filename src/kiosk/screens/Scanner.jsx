import React, { useEffect, useState } from "react";
import { Camera, CameraOff, Loader2, ArrowLeft } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import { useCameraScanner } from "../useCameraScanner";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, FOCUS } from "../kioskUi";
import { MOCK_BOOKINGS } from "../mockBookings";

// QR scan is the only way to verify a booking.
export default function Scanner({ autoStartCamera, onQr, onCameraError, onBack }) {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  const [showTestData, setShowTestData] = useState(false);
  const { videoRef, status, start, stop } = useCameraScanner({ onResult: onQr, onError: onCameraError });
  const scanning = status === "scanning";
  const starting = status === "starting";

  // "Try camera again" from the error screen: the user's tap on that button is the request.
  useEffect(() => {
    if (autoStartCamera) start();
  }, [autoStartCamera, start]);

  return (
    <section className="mx-auto grid w-full max-w-3xl xl:max-w-4xl flex-1 content-start gap-4 px-4 sm:px-8 py-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className={`${BTN_SECONDARY} !min-h-12 !px-4 !text-base`}>
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          {t("Back", "ត្រឡប់")}
        </button>
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl sm:text-4xl 2xl:text-5xl font-extrabold outline-none">
          {t("Scan your booking QR code", "ស្កេនកូដ QR នៃការកក់របស់អ្នក")}
        </h1>
      </div>

      {/* camera */}
      <div className={`${CARD} p-4 sm:p-6`}>
        <div className="relative mx-auto aspect-square w-full max-w-[min(640px,calc(100dvh-360px))] overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} muted playsInline className={`h-full w-full object-cover ${scanning ? "" : "invisible"}`} aria-label={t("Camera preview", "ការមើលកាមេរ៉ាជាមុន")} />
          {!scanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-gray-400">
              {starting ? <Loader2 className="h-14 w-14 animate-spin text-red-500" aria-hidden="true" /> : <CameraOff className="h-14 w-14" aria-hidden="true" />}
              <p className="text-lg">
                {starting
                  ? t("Waiting for camera permission…", "កំពុងរង់ចាំការអនុញ្ញាតកាមេរ៉ា…")
                  : t("The camera is off. Tap “Start scanning” to begin.", "កាមេរ៉ាបិទ។ ចុច “ចាប់ផ្តើមស្កេន” ដើម្បីចាប់ផ្តើម។")}
              </p>
            </div>
          )}
          {scanning && (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <span className="absolute left-[12%] top-[12%] h-12 w-12 rounded-tl-2xl border-l-4 border-t-4 border-red-500" />
              <span className="absolute right-[12%] top-[12%] h-12 w-12 rounded-tr-2xl border-r-4 border-t-4 border-red-500" />
              <span className="absolute bottom-[12%] left-[12%] h-12 w-12 rounded-bl-2xl border-b-4 border-l-4 border-red-500" />
              <span className="absolute bottom-[12%] right-[12%] h-12 w-12 rounded-br-2xl border-b-4 border-r-4 border-red-500" />
              <span className="kiosk-scan-line absolute left-[12%] right-[12%] h-0.5 bg-red-500 shadow-[0_0_12px_2px_rgba(239,68,68,0.8)]" />
            </div>
          )}
        </div>

        <p className="mt-3 text-center text-gray-400 2xl:text-2xl" role="status" aria-live="polite">
          {scanning ? t("Hold the QR code inside the frame.", "សូមដាក់កូដ QR ក្នុងស៊ុម។") : " "}
        </p>

        <div className="mt-2 flex justify-center">
          {scanning ? (
            <button type="button" onClick={stop} className={BTN_SECONDARY}>
              <CameraOff className="h-5 w-5" aria-hidden="true" />
              {t("Stop scanning", "បញ្ឈប់ការស្កេន")}
            </button>
          ) : (
            <button type="button" onClick={start} disabled={starting} className={`${BTN_PRIMARY} w-full max-w-xs sm:w-auto text-xl 2xl:min-h-20 2xl:text-3xl`}>
              <Camera className="h-6 w-6" aria-hidden="true" />
              {t("Start scanning", "ចាប់ផ្តើមស្កេន")}
            </button>
          )}
        </div>
      </div>

      {/* DEV ONLY: not rendered, and dropped from the bundle, in production builds */}
      {import.meta.env.DEV && (
        <div className={`${CARD} fixed bottom-3 right-3 z-40 max-h-[60vh] overflow-auto p-4 ${showTestData ? "w-[min(34rem,calc(100vw-1.5rem))]" : "w-auto"}`}>
          <button
            type="button"
            onClick={() => setShowTestData((v) => !v)}
            aria-expanded={showTestData}
            className={`w-full rounded-xl text-left text-lg font-bold ${FOCUS}`}
          >
            DEV ONLY · Prototype test data <span className="text-gray-500">{showTestData ? "−" : "+"}</span>
          </button>
          {showTestData && (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {MOCK_BOOKINGS.map((b) => (
                <li key={b.token} className="flex items-center gap-3 rounded-2xl bg-black p-3">
                  <div className="rounded-lg bg-white p-1.5 flex-none">
                    <QRCodeSVG value={b.token} size={64} level="M" role="img" aria-label={`QR ${b.scenario.en}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-gray-400">{t(b.scenario.en, b.scenario.km)}</p>
                    <button
                      type="button"
                      onClick={() => {
                        stop(); // a test scan, like a real one, leaves no camera running
                        onQr(b.token);
                      }}
                      className={`mt-1 rounded-lg border border-white/25 px-2.5 py-1 text-sm font-bold hover:bg-white/10 ${FOCUS}`}
                    >
                      Simulate scan
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
