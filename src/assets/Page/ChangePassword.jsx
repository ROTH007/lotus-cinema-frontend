// Replace a password: the only screen a temporary-password session can use, and open to anyone signed in.
// Dark theme, English and Khmer. The server checks everything; this explains what it will accept.
import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Loader2, LogOut } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import { Auth, AuthAPI } from "../../api/client";
import { homePath } from "./posShared";
import { MIN_PASSWORD, MAX_PASSWORD, passwordProblem, accountMessage } from "./accountShared";

const fieldCls = "w-full min-h-11 rounded-xl bg-[#0B0E17] border border-white/15 px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 disabled:opacity-50";

export default function ChangePassword() {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const forced = Auth.mustChange;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const problem = next ? passwordProblem(next, [user?.username, user?.email, current]) : null;
  const ready = !busy && current && next && !problem && next === again;

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setErr("");
    try {
      const r = await AuthAPI.changePassword(current, next);
      Auth.save(r.token, r.user, { mustChange: false }); // a fresh session: every other one has ended
      navigate(homePath(r.user.role), { replace: true });
    } catch (x) {
      setErr(accountMessage(x, t));
      setBusy(false);
    }
  };

  if (!user) return <Navigate to="/Login" replace />; // nobody signed in: there is nothing to change

  return (
    <main className="min-h-[100dvh] flex items-center justify-center bg-[#07080C] text-white px-4 py-10">
      <form onSubmit={submit} noValidate className="w-full max-w-md rounded-2xl bg-[#0F1422] border border-white/10 p-6 sm:p-8 shadow-2xl space-y-4" aria-labelledby="cp-title">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-red-600/20 text-red-400 flex items-center justify-center"><KeyRound className="w-5 h-5" aria-hidden="true" /></span>
          <h1 id="cp-title" className="text-xl font-bold">{forced ? t("Choose your own password", "ជ្រើសរើសពាក្យសម្ងាត់ផ្ទាល់ខ្លួន") : t("Change password", "ប្ដូរពាក្យសម្ងាត់")}</h1>
        </div>
        {forced && <p role="note" className="text-sm text-amber-200">{t("You signed in with a temporary password. Choose your own now: you cannot use anything else until you do.", "អ្នកបានចូលដោយពាក្យសម្ងាត់បណ្ដោះអាសន្ន។ សូមជ្រើសពាក្យសម្ងាត់ផ្ទាល់ខ្លួនឥឡូវនេះ៖ អ្នកមិនអាចប្រើអ្វីផ្សេងទៀតបានទេរហូតដល់អ្នកធ្វើដូច្នេះ។")}</p>}

        <div>
          <label htmlFor="cp-current" className="block text-sm font-semibold mb-1">{forced ? t("Temporary password", "ពាក្យសម្ងាត់បណ្ដោះអាសន្ន") : t("Current password", "ពាក្យសម្ងាត់បច្ចុប្បន្ន")}</label>
          <input id="cp-current" data-testid="cp-current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" className={fieldCls} autoFocus />
        </div>
        <div>
          <label htmlFor="cp-new" className="block text-sm font-semibold mb-1">{t("New password", "ពាក្យសម្ងាត់ថ្មី")}</label>
          <div className="flex gap-2">
            <input id="cp-new" data-testid="cp-new" type={show ? "text" : "password"} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" spellCheck={false} aria-invalid={!!problem} aria-describedby="cp-help" className={fieldCls} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t("Hide passwords", "លាក់ពាក្យសម្ងាត់") : t("Show passwords", "បង្ហាញពាក្យសម្ងាត់")} className="min-h-11 px-3 rounded-xl border border-white/15 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
              {show ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
          <p id="cp-help" className={`text-xs mt-1 ${problem ? "text-red-300" : "text-gray-400"}`}>
            {problem ? accountMessage(problem, t) : t(`${MIN_PASSWORD} to ${MAX_PASSWORD} characters. A long sentence is a good password, and spaces are fine.`, `${MIN_PASSWORD} ដល់ ${MAX_PASSWORD} តួអក្សរ។ ប្រយោគវែងគឺជាពាក្យសម្ងាត់ល្អ ហើយចន្លោះអាចប្រើបាន។`)}
          </p>
        </div>
        <div>
          <label htmlFor="cp-again" className="block text-sm font-semibold mb-1">{t("New password again", "ពាក្យសម្ងាត់ថ្មីម្ដងទៀត")}</label>
          <input id="cp-again" data-testid="cp-again" type={show ? "text" : "password"} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" spellCheck={false} aria-invalid={!!again && again !== next} className={fieldCls} />
          {again && again !== next && <p className="text-xs text-red-300 mt-1">{t("The two passwords are not the same.", "ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។")}</p>}
        </div>

        {err && <p role="alert" className="text-sm text-red-300">{err}</p>}

        <div className="flex flex-wrap gap-3 justify-between pt-1">
          <button type="button" onClick={() => { logout(); navigate("/Login", { replace: true }); }} className="min-h-11 px-4 rounded-xl border border-white/15 hover:bg-white/5 text-sm font-semibold inline-flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            <LogOut className="w-4 h-4" aria-hidden="true" /> {t("Sign out", "ចាកចេញ")}
          </button>
          <button type="submit" disabled={!ready} data-testid="cp-submit" className="min-h-11 px-5 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} {t("Save new password", "រក្សាទុកពាក្យសម្ងាត់ថ្មី")}
          </button>
        </div>
      </form>
    </main>
  );
}
