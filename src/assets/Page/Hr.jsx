// The HR officer's own page (/hr): the same frame as the Superadmin screens with one section. A Superadmin uses the HR section of /approvals.
// The page gate is cosmetic; the server checks the role on every /api/hr call.
import React from "react";
import { Navigate } from "react-router-dom";
import { Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import SuperadminShell from "./SuperadminShell";
import HrPortal from "./HrPortal";

const SECTIONS = [{ key: "employees", icon: Users, en: "Employees", km: "និយោជិត" }];

export default function Hr() {
  const { user, logout } = useAuth();
  const { t, isKhmer, toggleLanguage } = useLanguage();
  if (user?.role === "SUPERADMIN") return <Navigate to="/approvals?section=hr" replace />;
  if (user?.role !== "HR") return <div className="min-h-screen bg-[#07080C] text-white pt-28 text-center">{t("HR access only.", "សម្រាប់តែ HR ប៉ុណ្ណោះ។")}</div>;
  return (
    <SuperadminShell active="employees" onPick={() => {}} title={t("Employees", "និយោជិត")} t={t} isKhmer={isKhmer} toggleLanguage={toggleLanguage} user={user} onLogout={logout}
      sections={SECTIONS} roleLabel={["HR", "ធនធានមនុស្ស"]} bell={false}>
      <HrPortal t={t} isKhmer={isKhmer} role="HR" />
    </SuperadminShell>
  );
}
