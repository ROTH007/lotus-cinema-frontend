// Manager → Customers: everyone who has an account, with the name and photo
// they got from Google (if they signed in with Google) and how they log in.
import React, { useEffect, useMemo, useState } from "react";
import { Loader2, Search, Users } from "lucide-react";
import { ManagerAPI } from "../../api/client";
import { inputCls } from "./managerUtils";

function Avatar({ name, src }) {
  const [broken, setBroken] = useState(false);
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  return src && !broken ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className="w-10 h-10 rounded-full object-cover flex-none bg-gray-800"
    />
  ) : (
    <div className="w-10 h-10 rounded-full bg-gray-800 text-gray-300 flex items-center justify-center font-bold flex-none">
      {initial}
    </div>
  );
}

function Chip({ children, cls }) {
  return <span className={`text-[10px] font-semibold uppercase tracking-wide border rounded-full px-2 py-0.5 ${cls}`}>{children}</span>;
}

export default function ManagerCustomers({ t }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all"); // all | google | password

  useEffect(() => {
    ManagerAPI.customers()
      .then(setRows)
      .catch((e) => setError(e.message));
  }, []);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (rows || []).filter((u) => {
      if (filter === "google" && !u.has_google) return false;
      if (filter === "password" && !u.has_password) return false;
      if (!needle) return true;
      return [u.full_name, u.username, u.email].some((v) => (v || "").toLowerCase().includes(needle));
    });
  }, [rows, q, filter]);

  if (error) return <p className="text-red-400 text-sm">{error}</p>;
  if (!rows) return <Loader2 className="w-6 h-6 animate-spin text-gray-500" />;

  const FILTERS = [
    ["all", t("All", "ទាំងអស់")],
    ["google", "Google"],
    ["password", t("Password", "ពាក្យសម្ងាត់")],
  ];

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className={`${inputCls} pl-9`}
            placeholder={t("Search name or email", "ស្វែងរកឈ្មោះ ឬអ៊ីមែល")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === key ? "bg-red-600 text-white" : "bg-gray-800 text-gray-300 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 sm:ml-auto">
          {shown.length} / {rows.length}
        </p>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-8 text-center text-gray-500 text-sm">
          <Users className="w-8 h-8 mx-auto mb-2 text-gray-700" />
          {t("No customers found.", "រកមិនឃើញអតិថិជនទេ។")}
        </div>
      ) : (
        <ul className="space-y-2">
          {shown.map((u) => (
            <li key={u.user_id} className="flex items-center gap-3 rounded-2xl border border-gray-800 bg-gray-900/60 p-3">
              <Avatar name={u.full_name || u.username} src={u.picture_url} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold truncate">{u.full_name || u.username}</p>
                <p className="text-xs text-gray-400 truncate">{u.email}</p>
                <p className="text-[11px] text-gray-600 truncate">
                  @{u.username} · {t("Joined", "ចូលរួម")} {(u.created_at || "").slice(0, 10)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 flex-none">
                <div className="flex gap-1">
                  {u.role === "MANAGER" && <Chip cls="border-red-500/40 text-red-300">{t("Manager", "អ្នកគ្រប់គ្រង")}</Chip>}
                  {!!u.has_google && <Chip cls="border-blue-500/40 text-blue-300">Google</Chip>}
                  {!!u.has_password && <Chip cls="border-gray-600 text-gray-300">{t("Password", "ពាក្យសម្ងាត់")}</Chip>}
                </div>
                <p className="text-[11px] text-gray-500">
                  {u.bookings} {t("bookings", "ការកក់")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
