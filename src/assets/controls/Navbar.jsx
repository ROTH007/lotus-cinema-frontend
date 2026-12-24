// src/assets/controls/Navbar.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Heart,
  X,
  Languages,
  LogOut,
  LayoutDashboard,
  Ticket,
  Sun,
  Moon,
  User,
  Home,
  Tag,
  Popcorn,
  Phone,
  MapPin,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import { FavoritesAPI } from "../../api/client";
import { useTheme } from "../../context/ThemeContext";
import MovieSearch from "./MovieSearch";

// Same container the page content uses, so header and content line up.
const CONTAINER = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8";

const pill =
  "flex items-center gap-1.5 rounded-full border border-gray-700 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 hover:border-gray-500";

function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const { isKhmer, toggleLanguage, t } = useLanguage();
  const { user, logout, isManager } = useAuth();
  const isSuper = user?.role === "SUPERADMIN"; // closure approvals; the server checks the role again
  const isPos = user?.role === "POS_STAFF"; // the staff till
  const isHr = user?.role === "HR"; // the HR portal
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const closeMenu = () => setIsOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate("/");
  };

  // Favorites count comes from the database
  useEffect(() => {
    const updateFavorites = () => {
      if (!user) return setFavoritesCount(0);
      FavoritesAPI.list()
        .then((f) => setFavoritesCount(f.length))
        .catch(() => setFavoritesCount(0));
    };
    updateFavorites();
    window.addEventListener("favorites-change", updateFavorites);
    return () => window.removeEventListener("favorites-change", updateFavorites);
  }, [user]);

  const isActive = (to) =>
    to === "/" ? pathname === "/" : pathname.toLowerCase().startsWith(to);

  // second-row link (desktop): icon + label, active = white + red icon
  const rowLink = (to, Icon, label) => {
    const active = isActive(to);
    return (
      <Link
        key={to}
        to={to}
        className={`group flex items-center gap-2 text-sm font-semibold transition ${
          active ? "text-white" : "text-gray-400 hover:text-white"
        }`}
      >
        <Icon
          size={16}
          className={`transition ${
            active ? "text-red-500" : "text-gray-500 group-hover:text-red-500"
          }`}
        />
        {label}
      </Link>
    );
  };

  // mobile slide-menu link
  const mobileLinkClasses =
    "relative text-sm font-semibold uppercase tracking-wide text-gray-200 transition-all duration-300 hover:text-red-500 before:content-[''] before:absolute before:-bottom-1 before:left-0 before:w-0 before:h-[2px] before:bg-red-500 before:transition-all before:duration-300 hover:before:w-full";

  // The manager area has its own header (ManagerShell). After the hooks, so their order never changes.
  if (/^\/manager(\/|$)/i.test(pathname)) return null;

  return (
    <nav className="fixed top-0 w-full z-50 bg-black/60 backdrop-blur-md border-b border-gray-800 shadow-[0_2px_20px_rgba(0,0,0,0.4)]">
      <div className={CONTAINER}>
        {/* ===== ROW 1: search | logo | actions ===== */}
        <div className="relative flex items-center justify-between h-16">
          {/* Search (desktop, left) */}
          <div className="hidden md:block md:w-64 lg:w-80">
            <MovieSearch idPrefix="search-desktop" />
          </div>

          {/* Logo — left on mobile, centered on desktop */}
          <Link
            to="/"
            onClick={closeMenu}
            className="flex items-center gap-2 text-2xl font-extrabold text-white md:absolute md:left-1/2 md:-translate-x-1/2"
          >
            <img src="/videos/logo.png" alt="Logo" className="w-20 h-20 object-contain" />
            
          </Link>

          {/* Actions (desktop, right) */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3">
            {!user && (
              <Link to="/Movie" className={pill}>
                <Ticket size={16} /> {t("Ticket", "សំបុត្រ")}
              </Link>
            )}

            {user ? (
              <>
                {isManager && (
                  <Link
                    to="/manager"
                    className="flex items-center gap-1.5 rounded-full border border-[#6e957e]/60 px-4 py-2 text-sm font-semibold text-[#a3c5b1] transition hover:bg-[#6e957e]/20"
                  >
                    <LayoutDashboard size={15} /> {t("Manager", "អ្នកគ្រប់គ្រង")}
                  </Link>
                )}
                {isSuper && (
                  <Link
                    to="/approvals"
                    className="flex items-center gap-1.5 rounded-full border border-[#6e957e]/60 px-4 py-2 text-sm font-semibold text-[#a3c5b1] transition hover:bg-[#6e957e]/20"
                  >
                    <ShieldCheck size={15} /> {t("Approvals", "ការយល់ព្រម")}
                  </Link>
                )}
                {isPos && (
                  <Link
                    to="/pos"
                    className="flex items-center gap-1.5 rounded-full border border-[#6e957e]/60 px-4 py-2 text-sm font-semibold text-[#a3c5b1] transition hover:bg-[#6e957e]/20"
                  >
                    <LayoutDashboard size={15} /> {t("Till", "ម៉ាស៊ីនលក់")}
                  </Link>
                )}
                {isHr && (
                  <Link
                    to="/hr"
                    className="flex items-center gap-1.5 rounded-full border border-[#6e957e]/60 px-4 py-2 text-sm font-semibold text-[#a3c5b1] transition hover:bg-[#6e957e]/20"
                  >
                    <LayoutDashboard size={15} /> {t("HR", "ធនធានមនុស្ស")}
                  </Link>
                )}
                <Link to="/my-bookings" className={pill}>
                  <Ticket size={16} /> {t("Tickets", "សំបុត្រ")}
                </Link>
                <span className="hidden xl:block text-xs text-gray-400 max-w-[90px] truncate">
                  {user.username}
                </span>
                <button onClick={handleLogout} className={pill}>
                  <LogOut size={15} /> {t("Logout", "ចេញ")}
                </button>
              </>
            ) : (
              <Link to="/Login" className={pill}>
                <User size={16} /> {t("Join Now", "ចូលគណនី")}
              </Link>
            )}

            {/* Favorites */}
            <Link
              to="/favorites"
              title={t("Favorite Movies", "ភាពយន្តចំណូលចិត្ត")}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-700 bg-white/5 text-gray-200 transition hover:bg-white/10 hover:text-red-500"
            >
              <Heart size={18} />
              {favoritesCount > 0 && (
                <span className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">
                  {favoritesCount}
                </span>
              )}
            </Link>

            {/* Language */}
            <button
              onClick={toggleLanguage}
              className="flex h-10 items-center gap-1.5 rounded-full border border-gray-700 bg-white/5 px-3 text-sm font-semibold text-white transition hover:bg-red-600 hover:border-red-600"
            >
              <Languages size={16} />
              <span>{isKhmer ? "EN" : "KM"}</span>
            </button>

            {/* Theme */}
            {/* <button
              onClick={toggleTheme}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-700 bg-white/5 text-gray-200 transition hover:bg-white/10"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button> */}
          </div>

          {/* Mobile: search + menu button */}
          <div className="md:hidden flex items-center gap-1">
            <MovieSearch idPrefix="search-mobile" />
            <button
              onClick={() => setIsOpen(true)}
              aria-label="Open Menu"
              className="p-2 text-gray-300 hover:text-white hover:bg-gray-800/70 rounded focus:outline-none"
            >
              <svg
                className="h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* ===== ROW 2 (desktop): links | all cinemas ===== */}
        <div className="hidden md:flex items-center justify-between h-11 border-t border-gray-800/70">
          <div className="flex items-center gap-6 lg:gap-8">
            {rowLink("/", Home, t("Home", "ទំព័រដើម"))}
            {rowLink("/snacks", Popcorn, t("Snacks", "អាហារសម្រន់"))}
            {rowLink("/offers", Tag, t("Offers", "ការផ្តល់ជូន"))}
            {rowLink("/locations", MapPin, t("Locations", "ទីតាំង"))}
            {rowLink("/contact", Phone, t("Contact", "ទាក់ទង"))}
          </div>

          <Link
            to="/locations"
            className="flex items-center gap-2 text-sm font-semibold text-white transition hover:text-red-500"
          >
            <MapPin size={16} className="text-red-500" />
            {t("All Cinemas", "រោងកុនទាំងអស់")}
            <ChevronDown size={14} className="text-gray-400" />
          </Link>
        </div>
      </div>

      {/* ===== Mobile slide menu (unchanged behaviour) ===== */}
      <div
        className={`fixed top-0 right-0 h-full w-64 bg-black/95 backdrop-blur-md border-l border-gray-800 shadow-lg transform transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        } md:hidden z-50`}
      >
        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <span className="text-xl font-bold text-white">
            Lotus<span className="text-red-500">Cinema</span>
          </span>
          <button
            onClick={closeMenu}
            aria-label="Close Menu"
            className="p-2 text-gray-400 hover:text-red-500 transition"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex flex-col space-y-6 p-6 text-center overflow-y-auto max-h-[calc(100%-64px)]">
          <Link to="/" onClick={closeMenu} className={mobileLinkClasses}>
            {t("Home", "ទំព័រដើម")}
          </Link>
          <Link to="/snacks" onClick={closeMenu} className={mobileLinkClasses}>
            {t("Snacks", "អាហារសម្រន់")}
          </Link>
          <Link to="/offers" onClick={closeMenu} className={mobileLinkClasses}>
            {t("Offers", "ការផ្តល់ជូន")}
          </Link>
          <Link to="/locations" onClick={closeMenu} className={mobileLinkClasses}>
            {t("Locations", "ទីតាំង")}
          </Link>
          <Link to="/contact" onClick={closeMenu} className={mobileLinkClasses}>
            {t("Contact", "ទាក់ទង")}
          </Link>

          <Link
            to="/favorites"
            onClick={closeMenu}
            className="flex items-center justify-center space-x-2 text-gray-200 hover:text-red-500 transition"
          >
            <Heart size={22} />
            {favoritesCount > 0 && (
              <span className="text-sm font-semibold">
                {favoritesCount} {t("Favorites", "ចំណូលចិត្ត")}
              </span>
            )}
          </Link>

          <button
            onClick={toggleLanguage}
            className="flex items-center justify-center space-x-2 text-white bg-gray-800 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-600 transition"
          >
            <Languages size={18} />
            <span>{isKhmer ? "EN" : "KM"}</span>
          </button>

          <button
            onClick={toggleTheme}
            className="flex items-center justify-center gap-2 text-gray-200 bg-gray-800 px-4 py-2 rounded-lg text-sm font-semibold"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>

          {user ? (
            <>
              {isManager && (
                <Link
                  to="/manager"
                  onClick={closeMenu}
                  className="flex items-center justify-center gap-2 text-[#a3c5b1] border border-[#6e957e]/60 px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  <LayoutDashboard size={16} /> {t("Manager", "អ្នកគ្រប់គ្រង")}
                </Link>
              )}
              {isSuper && (
                <Link
                  to="/approvals"
                  onClick={closeMenu}
                  className="flex items-center justify-center gap-2 text-[#a3c5b1] border border-[#6e957e]/60 px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  <ShieldCheck size={16} /> {t("Approvals", "ការយល់ព្រម")}
                </Link>
              )}
              {isPos && (
                <Link
                  to="/pos"
                  onClick={closeMenu}
                  className="flex items-center justify-center gap-2 text-[#a3c5b1] border border-[#6e957e]/60 px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  <LayoutDashboard size={16} /> {t("Till", "ម៉ាស៊ីនលក់")}
                </Link>
              )}
              {isHr && (
                <Link
                  to="/hr"
                  onClick={closeMenu}
                  className="flex items-center justify-center gap-2 text-[#a3c5b1] border border-[#6e957e]/60 px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  <LayoutDashboard size={16} /> {t("HR", "ធនធានមនុស្ស")}
                </Link>
              )}
              <Link
                to="/my-bookings"
                onClick={closeMenu}
                className="flex items-center justify-center gap-2 text-gray-200 hover:text-red-500 text-sm font-semibold"
              >
                <Ticket size={16} /> {t("My Bookings", "ការកក់របស់ខ្ញុំ")}
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 text-white bg-gray-800 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-600 transition"
              >
                <LogOut size={16} /> {t("Logout", "ចេញ")} ({user.username})
              </button>
            </>
          ) : (
            <Link
              to="/Login"
              onClick={closeMenu}
              className="text-white bg-gradient-to-r from-red-600 to-red-800 px-4 py-2 rounded-lg text-sm font-semibold hover:from-red-500 hover:to-red-700 transition duration-300"
            >
              {t("Login", "ចូលគណនី")}
            </Link>
          )}
        </div>
      </div>

      {/* Overlay */}
      {isOpen && (
        <div onClick={closeMenu} className="fixed inset-0 bg-black/50 backdrop-blur-sm md:hidden"></div>
      )}
    </nav>
  );
}

export default Navbar;