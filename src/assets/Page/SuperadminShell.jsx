// The Superadmin's own frame: a collapsible sidebar (a drawer on phones), a header with the account, language and logout,
// and a confirmation dialog. Layout only; which section shows, and what it may do, stays in Approvals.jsx and the server.
import React, { useEffect, useRef, useState } from "react";
import { Building2, ChevronsLeft, History, Languages, LayoutDashboard, LogOut, Menu, ShieldAlert, UserCog, X } from "lucide-react";
import { SECTIONS } from "./superadminSections";
import NotificationBell from "./NotificationBell";


function Nav({ active, onPick, collapsed, t, onNavigate, sections }) {
  return (
    <nav aria-label={t("Superadmin sections", "ផ្នែកសុបើរអេដមីន")} className="flex-1 overflow-y-auto p-3 space-y-1">
      {sections.map((s) => {
        const Icon = s.icon;
        const on = active === s.key;
        return (
          <button
            key={s.key}
            type="button"
            onClick={() => {
              onPick(s.key);
              onNavigate?.();
            }}
            aria-current={on ? "page" : undefined}
            title={collapsed ? t(s.en, s.km) : undefined}
            className={`w-full flex items-center gap-3 min-h-11 px-3 rounded-xl text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 ${on ? "bg-red-600/15 text-white border border-red-500/40" : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"}`}
          >
            <Icon className="w-5 h-5 flex-none" aria-hidden="true" />
            {!collapsed && <span className="truncate">{t(s.en, s.km)}</span>}
          </button>
        );
      })}
    </nav>
  );
}

export default function SuperadminShell({ active, onPick, title, t, isKhmer, toggleLanguage, user, onLogout, children, sections = SECTIONS, roleLabel = ["Superadmin", "សុបើរអេដមីន"], bell = true }) {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1280);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const brand = (
    <div className="flex items-center gap-3 px-4 h-16 border-b border-white/10 flex-none">
      <img src="/videos/logo.png" alt="" className="w-9 h-9 object-contain flex-none" />
      {!collapsed && (
        <div className="leading-tight min-w-0">
          <p className="font-semibold truncate">Lotus Cinema</p>
          <p className="text-xs text-red-400">{t(roleLabel[0], roleLabel[1])}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="superadmin-root min-h-screen bg-[#07080C] text-white text-[15px]" lang={isKhmer ? "km" : "en"}>
      {/* Desktop and tablet sidebar */}
      <aside className={`hidden md:flex fixed inset-y-0 left-0 z-30 flex-col bg-[#0B0E17] border-r border-white/10 transition-[width] duration-200 ${collapsed ? "w-[72px]" : "w-64"}`}>
        {brand}
        <Nav active={active} onPick={onPick} collapsed={collapsed} t={t} sections={sections} />
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? t("Expand sidebar", "បង្ហាញម៉ឺនុយ") : t("Collapse sidebar", "បិទម៉ឺនុយ")}
          className="flex items-center gap-3 min-h-11 m-3 px-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500"
        >
          <ChevronsLeft className={`w-5 h-5 flex-none transition-transform ${collapsed ? "rotate-180" : ""}`} aria-hidden="true" />
          {!collapsed && <span>{t("Collapse", "បិទ")}</span>}
        </button>
      </aside>

      {/* Phone drawer */}
      {drawer && (
        <div className="md:hidden fixed inset-0 z-40">
          <button type="button" aria-label={t("Close menu", "បិទម៉ឺនុយ")} onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/60" />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] flex flex-col bg-[#0B0E17] border-r border-white/10">
            <div className="flex items-center justify-between pr-3">
              {brand}
              <button type="button" onClick={() => setDrawer(false)} aria-label={t("Close menu", "បិទម៉ឺនុយ")} className="min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-white/5">
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <Nav active={active} onPick={onPick} collapsed={false} t={t} sections={sections} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className={`transition-[padding] duration-200 ${collapsed ? "md:pl-[72px]" : "md:pl-64"}`}>
        <header className="sticky top-0 z-20 bg-[#07080C]/90 backdrop-blur border-b border-white/10">
          <div className="flex items-center gap-3 px-4 sm:px-6 h-16">
            <button type="button" onClick={() => setDrawer(true)} aria-label={t("Open menu", "បើកម៉ឺនុយ")} className="md:hidden min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-white/5">
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="text-xl sm:text-[28px] font-bold leading-tight truncate flex-1 min-w-0">{title}</h1>
            <div className="hidden sm:flex items-center gap-2 text-sm text-gray-300 min-w-0">
              <span className="truncate max-w-[180px]">{user?.username}</span>
              <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-red-500/15 text-red-300">{t(roleLabel[0], roleLabel[1])}</span>
            </div>
            {bell && <NotificationBell user={user} t={t} onGo={onPick} />}
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t("Switch language to Khmer", "ប្តូរភាសាទៅអង់គ្លេស")}
              className="flex items-center gap-2 min-h-11 px-3 rounded-xl border border-white/15 text-sm hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500"
            >
              <Languages className="w-4 h-4" aria-hidden="true" />
              <span>{isKhmer ? "EN" : "ខ្មែរ"}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-2 min-h-11 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t("Logout", "ចាកចេញ")}</span>
            </button>
          </div>
        </header>
        <main className="px-4 sm:px-6 py-6 max-w-[1400px] mx-auto space-y-6">{children}</main>
      </div>
    </div>
  );
}

// A real modal: role=dialog, focus starts on the safe choice (Cancel), Escape cancels, and the page behind is inert.
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, danger, busy, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body" className="w-full max-w-md rounded-2xl bg-[#0F1422] border border-white/10 p-6 shadow-2xl">
        <h2 id="confirm-title" className="text-xl font-bold">{title}</h2>
        <p id="confirm-body" className="text-[15px] text-gray-300 mt-3">{body}</p>
        <div className="flex flex-wrap justify-end gap-3 mt-6">
          <button ref={cancelRef} type="button" onClick={onCancel} disabled={busy} className="min-h-11 px-4 rounded-xl border border-white/15 hover:bg-white/5 disabled:opacity-50">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className={`min-h-11 px-4 rounded-xl font-semibold text-white disabled:opacity-50 ${danger ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
