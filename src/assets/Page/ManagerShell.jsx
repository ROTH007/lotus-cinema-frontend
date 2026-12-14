// The frame around every Manager tab: collapsible sidebar (a drawer on phones) and top bar.
// Layout and navigation only; which tab renders and who may see it stay in Manager.jsx.
import React, { useEffect, useState } from "react";
// Capitalised alias: the project's lint rule does not see <motion.div> as a use of `motion`.
import { AnimatePresence, motion as Motion } from "framer-motion";
import { Bell, CalendarPlus, ChevronsLeft, Clapperboard, Menu, Receipt, X } from "lucide-react";

// The site navbar above is 64px tall on phones and 108px from md up.
const BELOW_NAV = "top-16 md:top-[108px]";

function Brand({ compact, t }) {
  return (
    <div className="flex items-center gap-2 px-3 h-16 border-b border-white/10 overflow-hidden flex-none">
      <img src="/videos/logo.png" alt="Lotus Cinema" className="w-12 h-12 object-contain flex-none" />
      {!compact && (
        <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="leading-tight whitespace-nowrap">
          <p className="text-sm">Lotus Cinema</p>
          <p className="text-[11px] text-[#00D9FF]">{t("Manager", "អ្នកគ្រប់គ្រង")}</p>
        </Motion.div>
      )}
    </div>
  );
}

// `id` keeps the sliding highlight of the drawer and of the desktop sidebar apart.
function Links({ tabs, tab, onPick, compact, t, id }) {
  return (
    <nav aria-label={t("Manager sections", "ផ្នែកគ្រប់គ្រង")} className="flex-1 overflow-y-auto p-2 space-y-1">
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
            className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
              compact ? "justify-center" : ""
            } ${on ? "text-[#00D9FF]" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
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

export default function ManagerShell({ tabs, tab, setTab, user, t, children }) {
  const [compact, setCompact] = useState(() => window.innerWidth < 1024); // tablets start as an icon rail
  const [drawer, setDrawer] = useState(false);
  const [bell, setBell] = useState(false);
  const active = tabs.find((x) => x.key === tab);
  const ActiveIcon = active.icon;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setDrawer(false);
      setBell(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pick = (key) => {
    setTab(key);
    setDrawer(false);
    window.scrollTo({ top: 0 });
  };

  const action = "flex items-center gap-2 rounded-xl px-3 py-2 text-xs transition motion-safe:hover:-translate-y-0.5";
  const quiet = `${action} border border-white/10 bg-white/5 text-gray-200 hover:border-[#00D9FF]/50 hover:text-[#00D9FF]`;

  return (
    <div className="min-h-screen bg-[#08090D] text-white pt-16 md:pt-[108px]">
      <div className="flex">
        {/* desktop and tablet */}
        <aside
          className={`hidden md:flex flex-col flex-none sticky ${BELOW_NAV} h-[calc(100vh-108px)] border-r border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent ${
            compact ? "w-[72px]" : "w-60"
          }`}
        >
          <Brand compact={compact} t={t} />
          <Links tabs={tabs} tab={tab} onPick={pick} compact={compact} t={t} id="manager-active" />
          <button
            type="button"
            onClick={() => setCompact((c) => !c)}
            aria-expanded={!compact}
            aria-label={compact ? t("Expand sidebar", "ពង្រីករបារចំហៀង") : t("Collapse sidebar", "បង្រួមរបារចំហៀង")}
            className="m-2 flex justify-center rounded-xl p-2 text-gray-400 hover:text-white hover:bg-white/5"
          >
            <ChevronsLeft className={`w-4 h-4 transition-transform ${compact ? "rotate-180" : ""}`} />
          </button>
        </aside>

        {/* phone drawer, above the site navbar */}
        <AnimatePresence>
          {drawer && (
            <div className="md:hidden fixed inset-0 z-[60]">
              <Motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawer(false)}
                className="absolute inset-0 bg-black/70"
              />
              <Motion.aside
                role="dialog"
                aria-modal="true"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="relative flex flex-col w-64 max-w-[80vw] h-full bg-[#08090D] border-r border-white/10"
              >
                <button
                  type="button"
                  onClick={() => setDrawer(false)}
                  aria-label={t("Close menu", "បិទម៉ឺនុយ")}
                  className="absolute right-2 top-4 p-2 text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
                <Brand t={t} />
                <Links tabs={tabs} tab={tab} onPick={pick} t={t} id="manager-active-drawer" />
              </Motion.aside>
            </div>
          )}
        </AnimatePresence>

        <div className="flex-1 min-w-0">
          {/* top bar */}
          <header className={`sticky ${BELOW_NAV} z-30 flex items-center gap-2 sm:gap-3 h-16 px-4 sm:px-6 border-b border-white/10 bg-[#08090D]/90 backdrop-blur`}>
            <button type="button" onClick={() => setDrawer(true)} aria-label={t("Open menu", "បើកម៉ឺនុយ")} className="md:hidden -ml-2 p-2 text-gray-300">
              <Menu className="w-5 h-5" />
            </button>
            <ActiveIcon className="hidden sm:block w-5 h-5 text-[#00D9FF] flex-none" />
            <h2 className="text-lg sm:text-xl truncate">{t(active.en, active.km)}</h2>

            <div className="ml-auto flex items-center gap-2">
              <button type="button" onClick={() => pick("movies")} className={`${quiet} hidden lg:flex`}>
                <Clapperboard className="w-4 h-4" /> {t("Movies", "ភាពយន្ត")}
              </button>
              <button type="button" onClick={() => pick("bookings")} className={`${quiet} hidden lg:flex`}>
                <Receipt className="w-4 h-4" /> {t("Bookings", "ការកក់")}
              </button>
              <button
                type="button"
                onClick={() => pick("showtimes")}
                aria-label={t("New showtime", "ម៉ោងបញ្ចាំងថ្មី")}
                className={`${action} bg-[#E50935] text-white hover:brightness-110`}
              >
                <CalendarPlus className="w-4 h-4" />
                <span className="hidden sm:inline">{t("New showtime", "ម៉ោងបញ្ចាំងថ្មី")}</span>
              </button>

              <div className="relative">
                <button type="button" onClick={() => setBell((b) => !b)} aria-expanded={bell} aria-label={t("Notifications", "ការជូនដំណឹង")} className={quiet}>
                  <Bell className="w-4 h-4" />
                </button>
                <AnimatePresence>
                  {bell && (
                    <Motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="absolute right-0 mt-2 w-60 rounded-2xl border border-white/10 bg-[#11131A] p-4 shadow-xl"
                    >
                      <p className="text-sm">{t("Notifications", "ការជូនដំណឹង")}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {t("Notifications are not set up yet.", "ការជូនដំណឹងមិនទាន់បានរៀបចំទេ។")}
                      </p>
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-2 pl-1">
                <span aria-hidden="true" className="w-9 h-9 rounded-full flex items-center justify-center bg-[#00D9FF]/15 border border-[#00D9FF]/40 text-[#00D9FF] uppercase">
                  {user.username?.[0]}
                </span>
                <span className="hidden xl:block text-xs leading-tight">
                  <span className="block max-w-[120px] truncate">{user.username}</span>
                  <span className="block text-gray-500">{t("Manager", "អ្នកគ្រប់គ្រង")}</span>
                </span>
              </div>
            </div>
          </header>

          {/* opacity only: a transform here would break the pages' own fixed popups */}
          <main className="px-4 sm:px-6 py-6 pb-16 max-w-6xl mx-auto">
            <Motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
              {children}
            </Motion.div>
          </main>
        </div>
      </div>
    </div>
  );
}
