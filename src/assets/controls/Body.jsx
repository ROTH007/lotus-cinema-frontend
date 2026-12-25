import React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { LanguageProvider } from "../../context/LanguageContext";
import { AuthProvider } from "../../context/AuthContext";
import { ThemeProvider } from "../../context/ThemeContext";
import Navbar from "./Navbar";
import Homes from "../Page/Homes";
import Footer from "./Footer";
import Buynow from "../Detailpage/Buynow";
import Login from "../Page/Login";
import MovieDetail from "../Detailpage/MovieDetail";
import Favorites from "../Detailpage/Favorite";
import Contact from "../Page/contact";
import Booking from "../Page/Booking";
import Ticket from "../Page/Ticket";
import MyBookings from "../Page/MyBookings";
import Manager from "../Page/Manager";
import Approvals from "../Page/Approvals";
import Pos from "../Page/Pos";
import Hr from "../Page/Hr";
import StaffScanner from "../Page/StaffScanner";
import ChangePassword from "../Page/ChangePassword";
import { useAuth } from "../../context/AuthContext";
import SnackPage from "../Page/SnackPage";
import OffersPage from "../Page/OffersPage";
import LocationPage from "../Page/LocationPage";
import KioskApp from "../../kiosk/KioskApp";
import HideOnKiosk from "../../kiosk/HideOnKiosk";

// The kiosk (Phase 1) is visible only in local development, or when the owner sets VITE_KIOSK_ENABLED=true at build time.
const KIOSK_ENABLED = import.meta.env.DEV || import.meta.env.VITE_KIOSK_ENABLED === "true";
const KioskChrome = KIOSK_ENABLED ? HideOnKiosk : React.Fragment; // Navbar/Footer are hidden on /kiosk only when it is enabled

// The Superadmin page, the staff till and the staff scanner have their own frames, so the customer navbar and footer step aside there.
function CustomerChrome({ children }) {
  const { pathname } = useLocation();
  return pathname.startsWith("/approvals") || pathname.startsWith("/pos") || pathname.startsWith("/hr") || pathname.startsWith("/staff-scanner") ? null : children;
}

// A session that started with a temporary password may only replace it: every other address goes to that screen.
function MustChangeRedirect() {
  const { user, mustChange } = useAuth();
  const { pathname } = useLocation();
  return user && mustChange && pathname !== "/change-password" ? <Navigate to="/change-password" replace /> : null;
}

function Body() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LanguageProvider>
        <BrowserRouter>
          <KioskChrome>
            <CustomerChrome>
              <Navbar />
            </CustomerChrome>
          </KioskChrome>

          <MustChangeRedirect />
          <Routes>
            <Route path="/" element={<Homes />} />
            <Route path="/snacks" element={<SnackPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/locations" element={<LocationPage />} />
            <Route path="/kiosk" element={KIOSK_ENABLED ? <KioskApp /> : <Navigate to="/" replace />} />
            <Route path="/Login" element={<Login />} />
            <Route path="/change-password" element={<ChangePassword />} />
            <Route path="/contact" element={<Contact />} />

            {/* Movie detail */}
            <Route path="/Detail/:id" element={<MovieDetail />} />

            {/* Booking flow: seat picker -> payment -> ticket */}
            <Route path="/booking/:showtimeId" element={<Booking />} />
            <Route path="/buynow/:id" element={<Buynow />} />
            <Route path="/ticket/:bookingId" element={<Ticket />} />
            <Route path="/my-bookings" element={<MyBookings />} />

            {/* Favorites */}
            <Route path="/favorites" element={<Favorites />} />

            {/* Manager area */}
            <Route path="/manager" element={<Manager />} />
            <Route path="/approvals" element={<Approvals />} />
            <Route path="/pos" element={<Pos />} />
            <Route path="/hr" element={<Hr />} />
            <Route path="/staff-scanner" element={<StaffScanner />} />

            {/* Removed pages: keep old links/bookmarks working */}
            <Route path="/Movie" element={<Navigate to="/" replace />} />
            <Route path="/products" element={<Navigate to="/" replace />} />
          </Routes>

          <KioskChrome>
            <CustomerChrome>
              <Footer />
            </CustomerChrome>
          </KioskChrome>
        </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default Body;