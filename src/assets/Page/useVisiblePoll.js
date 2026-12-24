// One poller for every screen that refreshes itself (the notification bell, the Live dashboard): it asks once a minute, and only while the tab
// is visible, online and used in the last 10 minutes. It backs off after failures and stops for good on 401/403 (signed out, wrong role).
// ask() returns the answer or throws (an error with .status); onData / onError get the outcome. Returns refresh() for a manual refresh.
import { useCallback, useEffect, useRef } from "react";
import { IDLE_MS, POLL_MS, nextDelay, shouldPoll } from "./notificationsShared";

export default function useVisiblePoll({ ask, onData, onError, enabled = true, key }) {
  const cb = useRef({});
  cb.current = { ask, onData, onError }; // the latest callbacks, without restarting the timer on every render
  const state = useRef({ failures: 0, lastActiveAt: Date.now(), halted: false, fetchedAt: 0 });

  const refresh = useCallback(async () => {
    const s = state.current;
    try {
      const r = await cb.current.ask();
      s.failures = 0;
      s.fetchedAt = Date.now();
      cb.current.onData(r);
    } catch (e) {
      if (e && (e.status === 401 || e.status === 403)) s.halted = true; // signed out or not allowed: stop asking
      s.failures += 1;
      cb.current.onError(e);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const s = state.current;
    s.halted = false;
    let cancelled = false; // this effect run only: a second run (React StrictMode, or a new user) never revives an old loop
    let timer;
    const ready = () => shouldPoll({ visible: document.visibilityState === "visible", online: navigator.onLine !== false, lastActiveAt: s.lastActiveAt });
    const tick = async () => {
      if (!cancelled && !s.halted && ready()) await refresh();
      if (!cancelled && !s.halted) timer = setTimeout(tick, nextDelay(s.failures));
    };
    const stale = () => Date.now() - s.fetchedAt > POLL_MS / 2;
    const touch = () => { const wasIdle = Date.now() - s.lastActiveAt >= IDLE_MS; s.lastActiveAt = Date.now(); if (wasIdle && !cancelled && !s.halted && stale()) refresh(); };
    const onVisible = () => { if (document.visibilityState === "visible" && !cancelled && !s.halted && stale()) refresh(); };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    tick();
    return () => { cancelled = true; clearTimeout(timer); events.forEach((e) => window.removeEventListener(e, touch)); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("online", onVisible); };
  }, [key, enabled, refresh]);

  return refresh;
}
