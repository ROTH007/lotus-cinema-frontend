// The Superadmin sections, in sidebar order. Keys are what Approvals.jsx renders.
import { Activity, Building2, History, LayoutDashboard, Radio, ShieldAlert, Store, UserCog, Users } from "lucide-react";

export const SECTIONS = [
  { key: "overview", icon: LayoutDashboard, en: "Overview", km: "ទិដ្ឋភាពទូទៅ" },
  { key: "live", icon: Radio, en: "Live", km: "ផ្ទាល់" },
  { key: "branches", icon: Building2, en: "Branches", km: "សាខា" },
  { key: "approvals", icon: ShieldAlert, en: "Approvals", km: "ការអនុម័ត" },
  { key: "history", icon: History, en: "Approval History", km: "ប្រវត្តិអនុម័ត" },
  { key: "pos", icon: Store, en: "POS", km: "ម៉ាស៊ីនលក់" },
  { key: "status", icon: Activity, en: "System Status", km: "ស្ថានភាពប្រព័ន្ធ" },
  { key: "hr", icon: Users, en: "HR", km: "ធនធានមនុស្ស" },
  { key: "access", icon: UserCog, en: "Manager Access", km: "សិទ្ធិអ្នកគ្រប់គ្រង" },
];

