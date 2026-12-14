// Smart Ticket Kiosk — Phase 1 UI prototype (route: /kiosk).
// Welcome -> Scanner -> Verifying -> Booking details -> Printing -> Success,
// with an Error screen for every failure. With the local kiosk agent (agentClient.js)
// verify and print are real; without it, mock data (DEV / kiosk builds) is used.
import React, { useCallback, useEffect, useState } from "react";
import "./kiosk.css";
import KioskShell from "./KioskShell";
import Welcome from "./screens/Welcome";
import Scanner from "./screens/Scanner";
import Verifying from "./screens/Verifying";
import BookingDetails from "./screens/BookingDetails";
import Printing from "./screens/Printing";
import Success from "./screens/Success";
import ErrorScreen from "./screens/ErrorScreen";
import AgentPrinting from "./screens/AgentPrinting";
import StaffGate from "./screens/StaffGate";
import { lockStaff, staffUnlocked } from "./staffSession";
import { agentPresent, agentScan } from "./agentClient";
import { KIOSK_MOCK_ENABLED } from "./mockBookings";
import { verifyQrText, RESULT } from "./verifyBooking";
import { useLanguage } from "../context/LanguageContext";

const VERIFY_DELAY_MS = 1400;
const IDLE_MS = 75_000; // no tap or key press for this long -> back to the welcome screen
const IDLE_EVENTS = ["pointerdown", "touchstart", "keydown"];
const IDLE_SCREENS = ["details", "error", "success"]; // the screens that wait for a customer tap
const STEP_OF = { welcome: 0, scanner: 1, verifying: 2, details: 2, error: 2, printing: 3, success: 3 };

const INITIAL = { screen: "welcome", scanOptions: {}, input: null, result: null, errorCode: null, errorBooking: null, idleNotice: false };

// Staff unlock the kiosk first. This only hides the screen in this tab; it protects no server data.
export default function KioskApp() {
  const [unlocked, setUnlocked] = useState(staffUnlocked);
  const lock = useCallback(() => {
    lockStaff();
    setUnlocked(false);
  }, []);

  if (unlocked) return <KioskFlow onLock={lock} />;
  return (
    <KioskShell step={0} showStartOver={false}>
      <StaffGate onUnlock={() => setUnlocked(true)} />
    </KioskShell>
  );
}

function KioskFlow({ onLock }) {
  const { t } = useLanguage();
  const [state, setState] = useState(INITIAL);
  const [session, setSession] = useState(0); // bumping it remounts every screen = clean state
  const go = (patch) => setState((s) => ({ ...s, ...patch }));

  const reset = useCallback(() => {
    setState(INITIAL);
    setSession((n) => n + 1);
  }, []);

  // Idle timer: any tap, key press or screen change re-arms it. Armed only on IDLE_SCREENS, so it
  // never runs on the scanner (the scan has its own timeout in useCameraScanner), while verifying,
  // or while printing (a print must never be cut off). Leaving an armed screen clears it.
  useEffect(() => {
    if (!IDLE_SCREENS.includes(state.screen)) return undefined;
    let timer;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setState({ ...INITIAL, idleNotice: true });
        setSession((n) => n + 1);
      }, IDLE_MS);
    };
    arm();
    IDLE_EVENTS.forEach((e) => window.addEventListener(e, arm, { passive: true }));
    return () => {
      clearTimeout(timer);
      IDLE_EVENTS.forEach((e) => window.removeEventListener(e, arm));
    };
  }, [state.screen]);

  // An expired unlock takes effect on the welcome screen, so it never cuts off a customer or a print.
  useEffect(() => {
    if (state.screen !== "welcome") return undefined;
    const check = () => !staffUnlocked() && onLock();
    check();
    const timer = setInterval(check, 30_000);
    return () => clearInterval(timer);
  }, [state.screen, onLock]);

  const openScanner = (scanOptions = {}) => go({ screen: "scanner", scanOptions, input: null, result: null, errorCode: null, errorBooking: null });
  const startVerify = (qrText) => go({ screen: "verifying", input: qrText });
  const showError = (code, booking = null) => go({ screen: "error", errorCode: code, errorBooking: booking });

  // Verifying: ask the local agent. Mock data is used only when there is no agent.
  useEffect(() => {
    if (state.screen !== "verifying") return undefined;
    let cancelled = false;
    let timer;
    const show = (result) => {
      if (cancelled) return;
      if (result.code === RESULT.VALID) go({ screen: "details", result });
      else go({ screen: "error", errorCode: result.code, errorBooking: result.booking });
    };
    (async () => {
      if (await agentPresent()) {
        try {
          const r = await agentScan(state.input);
          show({ code: r.result, booking: r.ticket || null, verifyId: r.verifyId });
        } catch (e) {
          if (e.code === "STAFF_LOGIN_REQUIRED") return !cancelled && onLock();
          show({ code: e.code === "INVALID_TOKEN" ? RESULT.INVALID_QR : e.code, booking: null });
        }
      } else if (!cancelled) {
        timer = setTimeout(() => show(KIOSK_MOCK_ENABLED ? verifyQrText(state.input) : { code: "GENERIC", booking: null }), VERIFY_DELAY_MS);
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state.screen, state.input, onLock]);

  const printed = useCallback(() => setState((s) => ({ ...s, screen: "success" })), []);
  const printFailed = useCallback(
    // the unlock ran out before printing began: ask for the staff password again
    (code) => (code === "STAFF_LOGIN_REQUIRED" ? onLock() : setState((s) => ({ ...s, screen: "error", errorCode: code, errorBooking: null }))),
    [onLock]
  );

  const onErrorAction = (id) => {
    if (id === "scan") openScanner();
    else if (id === "camera") openScanner({ autoStartCamera: true });
    else reset();
  };

  const printAllowed = state.result?.code === RESULT.VALID; // never print anything else
  const { screen } = state;

  return (
    <KioskShell step={STEP_OF[screen]} showStartOver={screen !== "welcome" && screen !== "printing"} onStartOver={reset}>
      <div key={`${session}-${screen}`} className="flex flex-1 flex-col">
        {screen === "welcome" && state.idleNotice && (
          <p role="status" className="px-4 pt-6 text-center text-xl font-semibold text-gray-300">
            {t("Welcome back", "សូមស្វាគមន៍ម្ដងទៀត")}
          </p>
        )}
        {screen === "welcome" && <Welcome onScan={() => openScanner()} />}
        {screen === "scanner" && (
          <Scanner
            autoStartCamera={!!state.scanOptions.autoStartCamera}
            onQr={startVerify}
            onCameraError={(code) => showError(code)}
            onBack={reset}
          />
        )}
        {screen === "verifying" && <Verifying />}
        {screen === "details" && state.result && (
          <BookingDetails result={state.result} onPrint={() => printAllowed && go({ screen: "printing" })} onCancel={reset} />
        )}
        {screen === "printing" && printAllowed && (state.result.verifyId
          ? <AgentPrinting verifyId={state.result.verifyId} booking={state.result.booking} onDone={printed} onFail={printFailed} />
          : <Printing booking={state.result.booking} onDone={printed} />)}
        {screen === "success" && printAllowed && <Success booking={state.result.booking} onDone={reset} />}
        {screen === "error" && <ErrorScreen code={state.errorCode} booking={state.errorBooking} onAction={onErrorAction} />}
      </div>
      {screen !== "printing" && (
        <button type="button" onClick={onLock} className="mx-auto mb-3 rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-400 hover:bg-white/10">
          {t("Lock", "ចាក់សោ")}
        </button>
      )}
    </KioskShell>
  );
}
