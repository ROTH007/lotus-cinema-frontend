// The frame around every Manager tab: collapsible sidebar (a drawer on phones) and top bar.
// Layout and navigation only; which tab renders and who may see it stay in Manager.jsx.
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
// Capitalised alias: the project's lint rule does not see <motion.div> as a use of `motion`.
import { AnimatePresence, motion as Motion } from "framer-motion";
import { Bell, CalendarPlus, ChevronsLeft, Clapperboard, ExternalLink, Languages, LogOut, Menu, Receipt, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

function Brand({ t }) {
  return (
    <div className="flex items-center gap-2 flex-none">
      <img src="/videos/logo.png" alt="Lotus Cinema" className="w-11 h-11 object-contain flex-none" />
      <div className="hidden sm:block leading-tight whitespace-nowrap">
        <p className="text-sm">Lotus Cinema</p>
        <p className="text-[11px] text-[#00D9FF]">{t("Manager", "អ្នកគ្រប់គ្រង")}</p>
      </div>
    </div>
  );
}

// `id` keeps the sliding highlight of the drawer and of the desktop sidebar apart.
function Links({ tabs, tab, onPick, compact, t, id }) {
  return (
    <nav aria-label={t("Manager sections", "ផ្នែកគ្រប់គ្រង")} className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1">
      {tabs.map((x) => {
        const Icon = x.icon;
        const on = tab === x.key;
        return (
          <button
            key={x.key}
            type="button"
            onClick={() => onPick(x.key)}
            aria-current={on ? "page" : undefined}
            title={compact ? t(x.en, x.km) : undefined}
            aria-label={t(x.en, x.km)}
            className={`relative w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors ${on ? "text-[#00D9FF]" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
          >
            {on && (
              <Motion.span
                layoutId={id}
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
                className="absolute inset-0 rounded-xl bg-[#00D9FF]/10 border border-[#00D9FF]/30"
              />
            )}
            <Icon className="relative w-4 h-4 flex-none" />
            {!compact && <span className="relative whitespace-nowrap">{t(x.en, x.km)}</span>}
          </button>
        );
      })}
    </nav>
  );
}

export default function ManagerShell({ tabs, tab, setTab, user, t, branchLabel, children }) {
  const [compact, setCompact] = useState(() => window.innerWidth < 1024); // tablets start as an icon rail
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(null); // "bell" | "profile" | null
  const { logout } = useAuth();
  const { isKhmer, toggleLanguage } = useLanguage();
  const navigate = useNavigate();
  const active = tabs.find((x) => x.key === tab);
  const ActiveIcon = active.icon;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setDrawer(false);
      setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // keep the scrollbar's room, so short and tall tabs do not shift sideways
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.scrollbarGutter;
    root.style.scrollbarGutter = "stable";
    return () => {
      root.style.scrollbarGutter = before;
    };
  }, []);

  const pick = (key) => {
    setTab(key);
    setDrawer(false);
    setMenu(null);
    window.scrollTo({ top: 0 });
  };

  const action = "flex items-center gap-2 rounded-xl p-2 md:px-3 text-xs transition motion-safe:hover:-translate-y-0.5";
  const quiet = `${action} border border-white/10 bg-white/5 text-gray-200 hover:border-[#00D9FF]/50 hover:text-[#00D9FF]`;
  const shortcuts = [
    { key: "movies", icon: Clapperboard, label: t("Movies", "ភាពយន្ត"), cls: quiet },
    { key: "bookings", icon: Receipt, label: t("Bookings", "ការកក់"), cls: quiet },
    // the one red thing on the bar: the main action
    { key: "showtimes", icon: CalendarPlus, label: t("New showtime", "ម៉ោងបញ្ចាំងថ្មី"), cls: `${action} bg-[#E50935] text-white hover:brightness-110` },
  ];
  const item = "w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-left hover:bg-white/5";
  const popup = {
    initial: { opacity: 0, y: -6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -6 },
    className: "absolute right-0 mt-2 w-60 rounded-2xl border border-white/10 bg-[#11131A] shadow-xl",
  };

  return (
    <div className="min-h-screen bg-[#08090D] text-white">
      {/* the only header on manager pages (the site navbar is hidden here) */}
      <header className="sticky top-0 z-30 flex items-center gap-1.5 sm:gap-3 h-16 px-3 sm:px-4 border-b border-white/10 bg-[#08090D]">
        <button type="button" onClick={() => setDrawer(true)} aria-label={t("Open menu", "បើកម៉ឺនុយ")} className="md:hidden p-1.5 text-gray-300">
          <Menu className="w-5 h-5" />
        </button>
        <Brand t={t} />
        {branchLabel && (
          <span title={branchLabel} className="max-w-[40vw] sm:max-w-[260px] truncate rounded-full border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-3 py-1 text-xs text-[#00D9FF]">
            {t("Branch", "សាខា")}: {branchLabel}
          </span>
        )}

        {menu && <div aria-hidden="true" onClick={() => setMenu(null)} className="fixed inset-0" />}

        <div className="relative ml-auto flex items-center gap-1.5 sm:gap-2">
          {shortcuts.map((x) => {
            const Icon = x.icon;
            return (
              <button key={x.key} type="button" onClick={() => pick(x.key)} aria-label={x.label} title={x.label} className={x.cls}>
                <Icon className="w-4 h-4" />
                <span className="hidden md:inline whitespace-nowrap">{x.label}</span>
              </button>
            );
          })}

          <div className="relative">
            <button type="button" onClick={() => setMenu((m) => (m === "bell" ? null : "bell"))} aria-expanded={menu === "bell"} aria-label={t("Notifications", "ការជូនដំណឹង")} className={`${action} border border-white/10 bg-white/5 text-gray-200 hover:text-[#00D9FF]`}>
              <Bell className="w-4 h-4" />
            </button>
            <AnimatePresence>
              {menu === "bell" && (
                <Motion.div {...popup}>
                  <div className="p-4">
                    <p className="text-sm">{t("Notifications", "ការជូនដំណឹង")}</p>
                    <p className="text-xs text-gray-500 mt-1">{t("Notifications are not set up yet.", "ការជូនដំណឹងមិនទាន់បានរៀបចំទេ។")}</p>
                  </div>
                </Motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button type="button" onClick={() => setMenu((m) => (m === "profile" ? null : "profile"))} aria-expanded={menu === "profile"} aria-label={t("Profile", "គណនី")} className="flex items-center gap-2">
              <span aria-hidden="true" className="w-9 h-9 rounded-full flex items-center justify-center bg-[#00D9FF]/15 border border-[#00D9FF]/40 text-[#00D9FF] uppercase">
                {user.username?.[0]}
              </span>
              <span className="hidden xl:block max-w-[120px] truncate text-xs">{user.username}</span>
            </button>
            <AnimatePresence>
              {menu === "profile" && (
                <Motion.div {...popup}>
                  <div className="px-4 py-3 border-b border-white/10">
                    <p className="text-sm truncate">{user.username}</p>
                    <p className="text-xs text-gray-500">{t("Manager", "អ្នកគ្រប់គ្រង")}</p>
                  </div>
                  {/* these lived in the site navbar, which is hidden here */}
                  <div className="p-2">
                    <Link to="/" className={`${item} text-[#00D9FF]`}>
                      <ExternalLink className="w-4 h-4" /> {t("Back to the website", "ត្រឡប់ទៅគេហទំព័រ")}
                    </Link>
                    <button type="button" onClick={toggleLanguage} className={item}>
                      <Languages className="w-4 h-4" /> {isKhmer ? "English" : "ភាសាខ្មែរ"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        navigate("/");
                      }}
                      className={item}
                    >
                      <LogOut className="w-4 h-4" /> {t("Logout", "ចេញ")}
                    </button>
                  </div>
                </Motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* desktop and tablet: a fixed width in each state */}
        <aside
          className={`hidden md:flex flex-col flex-none sticky top-16 h-[calc(100vh-4rem)] overflow-hidden border-r border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent ${
            compact ? "w-[72px]" : "w-60"
          }`}
        >
          <Links tabs={tabs} tab={tab} onPick={pick} compact={compact} t={t} id="manager-active" />
          <button
            type="button"
            onClick={() => setCompact((c) => !c)}
            aria-expanded={!compact}
            aria-label={compact ? t("Expand sidebar", "ពង្រីករបារចំហៀង") : t("Collapse sidebar", "បង្រួមរបារចំហៀង")}
            className="m-3 flex px-4 py-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5"
          >
            <ChevronsLeft className={`w-4 h-4 flex-none transition-transform ${compact ? "rotate-180" : ""}`} />
          </button>
        </aside>

        {/* phone drawer, above the header */}
        <AnimatePresence>
          {drawer && (
            <div className="md:hidden fixed inset-0 z-[60]">
              <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/70" />
              <Motion.aside
                role="dialog"
                aria-modal="true"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="relative flex flex-col w-64 max-w-[80vw] h-full bg-[#08090D] border-r border-white/10"
              >
                <div className="flex items-center justify-between h-16 px-3 border-b border-white/10 flex-none">
                  <Brand t={t} />
                  <button type="button" onClick={() => setDrawer(false)} aria-label={t("Close menu", "បិទម៉ឺនុយ")} className="p-2 text-gray-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <Links tabs={tabs} tab={tab} onPick={pick} t={t} id="manager-active-drawer" />
              </Motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* opacity only: a transform here would break the pages' own fixed popups */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 py-6 pb-10">
          <div className="max-w-6xl mx-auto">
            <h2 className="flex items-center gap-2 text-xl sm:text-2xl mb-4 sm:mb-6">
              <ActiveIcon className="w-5 h-5 text-[#00D9FF] flex-none" />
              {t(active.en, active.km)}
            </h2>
            <Motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
              {children}
            </Motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}
