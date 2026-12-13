// The kiosk is a full-screen app of its own: the website header and footer
// are not shown on /kiosk. Everything else renders exactly as before.
import { useLocation } from "react-router-dom";

export default function HideOnKiosk({ children }) {
  const { pathname } = useLocation();
  return pathname.toLowerCase().startsWith("/kiosk") ? null : children;
}
