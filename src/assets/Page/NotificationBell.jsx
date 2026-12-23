// The notification bell for staff headers (Superadmin, Manager, POS). The server derives the list (GET /api/notifications); this
// component only asks, shows and remembers what was looked at, in this browser, per user and per event.
// It asks once a minute, and only while the tab is visible, online and used in the last 10 minutes: an open idle tab costs nothing.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, CheckCheck, Info, Loader2 } from "lucide-react";
import { NotificationsAPI } from "../../api/client";
import { age, loadError } from "./systemStatusShared";
import { IDLE_MS, POLL_MS, TONE, describe, loadRead, markRead, nextDelay, prune, shouldPoll, summary, targetFor } from "./notificationsShared";

export default function NotificationBell({ user, t, onGo, buttonClass = "", align = "right" }) {
  const userId = Number(user?.id ?? user?.user_id ?? user?.userId);
  const role = user?.role;
  const [data, setData] = useState(null); // last good answer
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(() => loadRead(userId, window.localStorage));
  const box = useRef(null);
  const state = useRef({ failures: 0, lastActiveAt: Date.now(), halted: false, fetchedAt: 0 }) // halted: signed out, stop asking;

  const refresh = useCallback(async () => {
    try {
      const r = await NotificationsAPI.list();
      state.current.failures = 0;
      state.current.fetchedAt = Date.now();
      setData(r);
      setError(null);
      setRead((cur) => prune(cur, r.items)); // forget old entries; what is still listed keeps its read mark
    } catch (e) {
      if (e.status === 401 || e.status === 403) state.current.halted = true; // signed out or not a staff role: stop asking
      state.current.failures += 1;
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  // polling: a timer that only asks when the tab is visible, online and recently used
  useEffect(() => {
    if (!Number.isInteger(userId) || userId <= 0) return undefined;
    const s = state.current;
    s.halted = false;
    let cancelled = false; // this effect run only: a second run (React StrictMode, or a new user) never revives an old loop
    let timer;
    const ready = () => shouldPoll({ visible: document.visibilityState === "visible", online: navigator.onLine !== false, lastActiveAt: s.lastActiveAt });
    const tick = async () => {
      if (!cancelled && !s.halted && ready()) await refresh();
      if (!cancelled && !s.halted) timer = setTimeout(tick, nextDelay(s.failures));
    };
    const touch = () => { const wasIdle = Date.now() - s.lastActiveAt >= IDLE_MS; s.lastActiveAt = Date.now(); if (wasIdle && !cancelled && !s.halted && Date.now() - s.fetchedAt > POLL_MS / 2) refresh(); };
    const onVisible = () => { if (document.visibilityState === "visible" && !cancelled && !s.halted && Date.now() - s.fetchedAt > POLL_MS / 2) refresh(); };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    tick();
    return () => { cancelled = true; clearTimeout(timer); events.forEach((e) => window.removeEventListener(e, touch)); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("online", onVisible); };
  }, [userId, refresh]);

  // a different signed-in user in the same browser has their own read state
  useEffect(() => { setRead(loadRead(userId, window.localStorage)); setData(null); setLoading(true); }, [userId]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  const items = data?.items || [];
  const { unread, needAction } = summary(items, read);
  const mark = (keys) => setRead((cur) => markRead(userId, keys, cur, window.localStorage));
  const go = (item) => { mark([item.key]); const target = targetFor(role, item); if (target && onGo) { setOpen(false); onGo(target); } };
  const stale = error && data;
  const label = unread > 0 ? t(`Notifications: ${unread} new`, `ការជូនដំណឹង៖ ថ្មី ${unread}`) : needAction > 0 ? t(`Notifications: ${needAction} need action`, `ការជូនដំណឹង៖ ត្រូវធ្វើ ${needAction}`) : t("Notifications", "ការជូនដំណឹង");

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label={label} title={label}
        className={`relative flex items-center justify-center min-h-11 min-w-11 rounded-xl border border-white/15 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 ${buttonClass}`}>
        <Bell className="w-5 h-5" aria-hidden="true" />
        {unread > 0 ? (
          <span data-testid="bell-badge" className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-extrabold flex items-center justify-center">{unread > 9 ? "9+" : unread}</span>
        ) : needAction > 0 ? (
          <span data-testid="bell-dot" aria-hidden="true" className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-[#07080C]" />
        ) : null}
      </button>

      {open && (
        <div role="region" aria-label={t("Notifications", "ការជូនដំណឹង")}
          className={`fixed inset-x-2 top-[4.25rem] sm:absolute sm:inset-x-auto sm:top-full sm:mt-2 ${align === "left" ? "sm:left-0" : "sm:right-0"} sm:w-[26rem] max-h-[75vh] overflow-y-auto z-50 rounded-2xl border border-white/10 bg-[#0F1422] shadow-2xl text-white`}>
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 sticky top-0 bg-[#0F1422]">
            <p className="font-semibold flex-1">{t("Notifications", "ការជូនដំណឹង")}</p>
            {needAction > 0 && <span className="text-xs rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5">{t(`${needAction} need action`, `ត្រូវធ្វើ ${needAction}`)}</span>}
            <button type="button" onClick={() => mark(items.map((i) => i.key))} disabled={unread === 0}
              className="flex items-center gap-1 min-h-9 px-2 rounded-lg text-xs text-gray-300 hover:bg-white/5 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500">
              <CheckCheck className="w-4 h-4" aria-hidden="true" />{t("Mark all read", "សម្គាល់ថាបានអានទាំងអស់")}
            </button>
          </div>

          {loading && !data ? (
            <p className="flex items-center gap-2 p-4 text-sm text-gray-400" role="status"><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />{t("Loading…", "កំពុងផ្ទុក…")}</p>
          ) : !data ? (
            <div className="p-4 text-sm" role="alert">
              <p className="text-red-300">{loadError(error, t)}</p>
              <button type="button" onClick={refresh} className="mt-3 min-h-10 px-3 rounded-lg border border-white/15 hover:bg-white/5">{t("Try again", "ព្យាយាមម្តងទៀត")}</button>
            </div>
          ) : (
            <>
              {stale && <p className="px-4 py-2 text-xs text-yellow-300 bg-yellow-500/10" role="status">{t("Could not refresh. Showing the last answer.", "មិនអាចផ្ទុកឡើងវិញបានទេ។ កំពុងបង្ហាញចម្លើយចុងក្រោយ។")}</p>}
              {items.length === 0 ? (
                <p className="p-6 text-center text-sm text-gray-400">{t("Nothing needs your attention.", "គ្មានអ្វីត្រូវការការយកចិត្តទុកដាក់ទេ។")}</p>
              ) : (
                <ul className="p-2 space-y-2">
                  {items.map((i) => {
                    const d = describe(i, t);
                    const isRead = !!read[i.key];
                    const target = targetFor(role, i);
                    const Icon = i.severity === "info" ? Info : AlertTriangle;
                    const body = (
                      <>
                        <Icon className={`w-5 h-5 flex-none mt-0.5 ${i.severity === "critical" ? "text-red-400" : i.severity === "warn" ? "text-yellow-400" : "text-sky-300"}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1 text-left">
                          <span className={`block text-sm ${isRead ? "font-medium text-gray-200" : "font-semibold"}`}>{d.title}</span>
                          {d.detail && <span className="block text-xs text-gray-400 mt-0.5 break-words">{d.detail}</span>}
                          <span className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-gray-500">
                            {i.at && <span>{age(Math.max(0, Math.round((Date.now() - Date.parse(i.at)) / 1000)), t)}</span>}
                            {i.kind === "action" && <span className="rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 px-1.5">{t("Needs action", "ត្រូវធ្វើ")}</span>}
                            {!isRead && <span className="rounded-full bg-red-600/20 text-red-300 border border-red-500/30 px-1.5" data-testid="unread-tag">{t("New", "ថ្មី")}</span>}
                          </span>
                        </span>
                      </>
                    );
                    const cls = `w-full flex gap-3 items-start rounded-xl border p-3 ${TONE[i.severity] || TONE.info} ${isRead ? "opacity-80" : ""}`;
                    return (
                      <li key={i.key}>
                        {target ? <button type="button" onClick={() => go(i)} className={`${cls} hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500`}>{body}</button> : <div className={cls} onClick={() => mark([i.key])}>{body}</div>}
                      </li>
                    );
                  })}
                </ul>
              )}
              {data.truncated && <p className="px-4 pb-3 text-xs text-gray-500">{t("There are more than shown here. Deal with these first.", "មានច្រើនជាងដែលបង្ហាញនៅទីនេះ។ សូមដោះស្រាយទាំងនេះជាមុន។")}</p>}
              {data.unavailable?.length > 0 && <p className="px-4 pb-3 text-xs text-gray-500">{t("Some notifications are not available on this database yet.", "ការជូនដំណឹងខ្លះមិនទាន់មានលើមូលដ្ឋានទិន្នន័យនេះទេ។")}</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
