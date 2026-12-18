// The coloured status label for a branch, shared by Manager → Locations and the Superadmin dashboard.
import React from "react";
import { STATUS_BADGE } from "./closureShared";

export default function StatusBadge({ status, t }) {
  const b = STATUS_BADGE[status] || STATUS_BADGE.INACTIVE;
  return <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${b.cls}`}>{t(b.en, b.km)}</span>;
}
