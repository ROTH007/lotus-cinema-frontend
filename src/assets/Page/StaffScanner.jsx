// The staff attendance scanner on its own page (/staff-scanner): a clean screen for a phone or tablet at the door, without the HR sidebar.
// It is the same ScanPanel, the same sign-in and the same /api/hr scan routes as before: a SIGNED-IN HR / Superadmin / manager holds the device, compares the photo with the
// person in front of them and taps to confirm. There is no unattended mode and no anonymous access: without a session this page only offers the sign-in.
// The page gate is cosmetic; the server checks the role, the branch and the confirmation ticket on every call.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Languages, Loader2, LogIn, LogOut, Maximize2, Minimize2 } from "lucide-react";
import { HrAPI } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { hrError } from "./hrShared";
import ScanPanel from "./ScanPanel";
import { SCANNER_PATH, canUseScanner, scannerHome } from "./scanShared";

const bar = "min-h-11 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 text-sm font-semibold inline-flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";
const ROLE_LABEL = { HR: ["HR", "ធនធានមនុស្ស"], SUPERADMIN: ["Superadmin", "សុបើរអេដមីន"], MANAGER: ["Manager", "អ្នកគ្រប់គ្រង"] };

function Message({ children, to, toText }) {
  return (
    <div className="max-w-md mx-auto mt-16 rounded-2xl border border-white/10 bg-[#0F1422] p-6 text-center space-y-4" role="alert" data-testid="scanner-gate">
      <p className="text-gray-200">{children}</p>
      <Link to={to} state={{ from: SCANNER_PATH }} className={`${bar} w-full`} data-testid="scanner-gate-link"><LogIn className="w-4 h-4" aria-hidden="true" />{toText}</Link>
    </div>
  );
}

export default function StaffScanner() {
  const { user, logout } = useAuth();
  const { t, isKhmer, toggleLanguage } = useLanguage();
  const allowed = !!user && canUseScanner(user.role);
  const [meta, setMeta] = useState(null);
  const [metaError, setMetaError] = useState(null);
  const [full, setFull] = useState(false);
  const canFull = typeof document !== "undefined" && !!document.fullscreenEnabled; // not on iPhone: the page still fills the screen

  useEffect(() => { if (allowed) HrAPI.meta().then(setMeta).catch(setMetaError); }, [allowed]);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggleFull = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); };

  const role = user && ROLE_LABEL[user.role];
  return (
    <div className="min-h-[100dvh] bg-[#07080C] text-white flex flex-col" lang={isKhmer ? "km" : "en"} data-testid="staff-scanner">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-white/10 bg-[#0B0E17]/95 px-3 sm:px-5 py-2 backdrop-blur">
        {allowed
          ? <Link to={scannerHome(user.role)} className={bar} aria-label={t("Back", "ត្រឡប់ក្រោយ")} data-testid="scanner-back"><ArrowLeft className="w-4 h-4" aria-hidden="true" /><span className="hidden sm:inline">{t("Back", "ត្រឡប់ក្រោយ")}</span></Link>
          : <Link to="/" className={bar} aria-label={t("Home", "ទំព័រដើម")}><ArrowLeft className="w-4 h-4" aria-hidden="true" /><span className="hidden sm:inline">{t("Home", "ទំព័រដើម")}</span></Link>}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base sm:text-lg font-bold"><span className="sm:hidden">{t("Staff scanner", "ម៉ាស៊ីនស្កេន")}</span><span className="hidden sm:inline">{t("Staff attendance scanner", "ម៉ាស៊ីនស្កេនវត្តមានបុគ្គលិក")}</span></h1>
          {allowed && <p className="truncate text-xs text-gray-400">{user.username} · {t(role[0], role[1])}</p>}
        </div>
        {allowed && canFull && <button type="button" className={bar} onClick={toggleFull} aria-pressed={full} aria-label={full ? t("Leave full screen", "ចេញពីអេក្រង់ពេញ") : t("Full screen", "អេក្រង់ពេញ")} data-testid="scanner-full">{full ? <Minimize2 className="w-4 h-4" aria-hidden="true" /> : <Maximize2 className="w-4 h-4" aria-hidden="true" />}</button>}
        <button type="button" className={bar} onClick={toggleLanguage} aria-label={t("Switch to Khmer", "ប្តូរទៅអង់គ្លេស")} data-testid="scanner-lang"><Languages className="w-4 h-4" aria-hidden="true" />{isKhmer ? "EN" : "ខ្មែរ"}</button>
        {allowed && <button type="button" className={bar} onClick={logout} aria-label={t("Sign out", "ចាកចេញ")} data-testid="scanner-logout"><LogOut className="w-4 h-4" aria-hidden="true" /><span className="hidden md:inline">{t("Sign out", "ចាកចេញ")}</span></button>}
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto p-3 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {!user && <Message to="/Login" toText={t("Sign in to scan", "ចូលដើម្បីស្កេន")}>{t("Sign in with your staff account to scan employee cards.", "សូមចូលដោយគណនីបុគ្គលិករបស់អ្នក ដើម្បីស្កេនប័ណ្ណនិយោជិត។")}</Message>}
        {user && !allowed && <Message to="/" toText={t("Go to the home page", "ទៅទំព័រដើម")}>{t("This page is for HR and managers only.", "ទំព័រនេះសម្រាប់តែ HR និងអ្នកគ្រប់គ្រងប៉ុណ្ណោះ។")}</Message>}
        {allowed && metaError && <div className="rounded-2xl border border-white/10 bg-[#0F1422] p-6 text-center" role="alert"><p className="text-red-400">{hrError(metaError, t)}</p></div>}
        {allowed && !metaError && !meta && <div className="flex justify-center py-16" role="status"><Loader2 className="w-7 h-7 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>}
        {allowed && meta && <ScanPanel t={t} isKhmer={isKhmer} meta={meta} />}
      </main>
    </div>
  );
}
