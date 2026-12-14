// Staff password screen in front of the kiosk. The unlock lives in this tab's sessionStorage only.
import React, { useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import { KioskAPI } from "../../api/client";
import { saveStaff } from "../staffSession";

const MESSAGES = {
  401: ["Wrong password.", "ពាក្យសម្ងាត់មិនត្រឹមត្រូវ។"],
  429: ["Too many attempts. Please try again in 15 minutes.", "ព្យាយាមច្រើនដងពេក។ សូមសាកល្បងម្ដងទៀតក្នុងរយៈពេល ១៥ នាទី។"],
  503: ["The staff password is not set up yet.", "ពាក្យសម្ងាត់បុគ្គលិកមិនទាន់បានកំណត់ទេ។"],
  other: ["Cannot reach the server. Please try again.", "មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេបានទេ។ សូមសាកល្បងម្ដងទៀត។"],
};

export default function StaffGate({ onUnlock }) {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token, expiresIn } = await KioskAPI.unlockKioskStaff(password);
      saveStaff(token, expiresIn);
      onUnlock();
    } catch (err) {
      setError(MESSAGES[err.status] || MESSAGES.other);
      setPassword("");
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
      <h1 ref={headingRef} tabIndex={-1} className="text-3xl sm:text-5xl font-extrabold outline-none">
        {t("Staff only", "សម្រាប់បុគ្គលិកប៉ុណ្ណោះ")}
      </h1>
      <form onSubmit={submit} className="mt-8 flex w-full max-w-sm flex-col gap-4">
        <label htmlFor="staff-password" className="text-lg text-gray-300">
          {t("Staff password", "ពាក្យសម្ងាត់បុគ្គលិក")}
        </label>
        <input
          id="staff-password"
          type="password"
          autoComplete="off"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-center text-xl"
        />
        <button type="submit" disabled={busy} className="rounded-xl bg-red-600 px-6 py-3 text-xl font-bold hover:bg-red-500 disabled:opacity-50">
          {t("Unlock", "ដោះសោ")}
        </button>
        {error && <p role="alert" className="text-red-400">{t(...error)}</p>}
      </form>
    </section>
  );
}
