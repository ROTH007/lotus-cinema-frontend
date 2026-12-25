import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "@fortawesome/fontawesome-free/css/all.min.css";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import GoogleSignIn from "./GoogleSignIn";
import { homePath } from "./posShared";
import { afterSignIn } from "./scanShared";
import { Auth } from "../../api/client";
import { accountMessage } from "./accountShared";

function Login() {
  const { t } = useLanguage();
  const { login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state || {}).from; // only "/staff-scanner" is honoured (afterSignIn)

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  // why the last session ended (revoked, suspended...), shown once
  const [notice] = useState(() => { const f = Auth.takeFlash(); return f ? accountMessage({ code: f.code, message: f.message }, t) : ""; });
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      let user;
      if (mode === "login") {
        user = await login(form.email, form.password);
      } else {
        user = await register({
          username: form.username,
          email: form.email,
          password: form.password,
        });
      }
      navigate(Auth.mustChange ? "/change-password" : afterSignIn(from, user.role, homePath(user.role)));
    } catch (err) {
      setError(accountMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = async (credential) => {
    setError("");
    setBusy(true);
    try {
      const user = await loginWithGoogle(credential);
      navigate(afterSignIn(from, user.role, homePath(user.role)));
    } catch (err) {
      setError(err.message || t("Google sign-in failed. Please try again.", "ការចូលដោយ Google បរាជ័យ។ សូមព្យាយាមម្តងទៀត។"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-[100dvh] flex items-center justify-center bg-cover bg-center py-8 px-3 sm:px-6 md:px-10 relative"
      style={{
        backgroundImage:
          "url('https://i.pinimg.com/1200x/19/8b/2f/198b2f01e73b905772279616eccc7c65.jpg')",
      }}
    >
      <div className="absolute inset-0 bg-black/55" />

      <div className="relative w-full max-w-5xl border border-gray-700 rounded-2xl sm:rounded-[30px] p-2.5 sm:p-6 md:p-8 text-white font-sans bg-black/90 backdrop-blur-sm">
        <div className="flex flex-col md:flex-row bg-black rounded-xl sm:rounded-[24px] overflow-hidden">
          <div className="w-full md:w-1/2 bg-[#1A1A1A] px-5 py-6 sm:p-8 flex flex-col items-center justify-center">
            <div className="flex flex-col items-center">
              <img
                src="/videos/logo.png"
                alt="Logo"
                className="w-14 sm:w-24 md:w-32 mb-2 drop-shadow-lg"
              />
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#a3c5b1] tracking-wide">
                Lotus Cinema
              </h1>
            </div>

            <div className="mt-4 flex w-full max-w-[280px] gap-1 bg-[#111] rounded-lg p-1">
              <button
                onClick={() => setMode("login")}
                className={`flex-1 text-xs sm:text-sm px-3 py-2 rounded-md font-semibold transition ${
                  mode === "login" ? "bg-[#6e957e] text-[#0d0d0d]" : "text-[#a3c5b1]"
                }`}
              >
                {t("LOGIN", "ចូលគណនី")}
              </button>
              <button
                onClick={() => setMode("signup")}
                className={`flex-1 text-xs sm:text-sm px-3 py-2 rounded-md font-semibold transition ${
                  mode === "signup" ? "bg-[#6e957e] text-[#0d0d0d]" : "text-[#a3c5b1]"
                }`}
              >
                {t("SIGN UP", "ចុះឈ្មោះ")}
              </button>
            </div>

            <h2 className="text-center text-base sm:text-xl md:text-2xl font-semibold mt-4 mb-2">
              {t("Welcome!", "សូមស្វាគមន៍!")}
            </h2>

            <p className="text-center text-[11px] sm:text-sm leading-relaxed text-gray-300 max-w-[260px] sm:max-w-xs">
              {t(
                "Welcome to Lotus Cinema. Log in to book seats, or sign up to get started.",
                "សូមស្វាគមន៍មកកាន់ Lotus Cinema។ ចូលគណនីដើម្បីកក់កៅអី ឬចុះឈ្មោះថ្មី។"
              )}
            </p>

            <form onSubmit={submit} className="mt-5 w-full max-w-[280px] space-y-2.5">
              {mode === "signup" && (
                <div className="relative">
                  <i className="fa-solid fa-user absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs sm:text-sm"></i>
                  <input
                    type="text"
                    value={form.username}
                    onChange={set("username")}
                    placeholder={t("Username", "ឈ្មោះអ្នកប្រើប្រាស់")}
                    className="w-full h-10 sm:h-11 bg-transparent border border-[#3b3b3b] rounded-lg px-9 text-xs sm:text-sm focus:outline-none focus:border-[#6e957e] transition"
                  />
                </div>
              )}

              <div className="relative">
                <i className="fa-solid fa-envelope absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs sm:text-sm"></i>
                <input
                  type="text"
                  value={form.email}
                  onChange={set("email")}
                  placeholder={t("Email or username", "អ៊ីមែល ឬ ឈ្មោះ")}
                  className="w-full h-10 sm:h-11 bg-transparent border border-[#3b3b3b] rounded-lg px-9 text-xs sm:text-sm focus:outline-none focus:border-[#6e957e] transition"
                />
              </div>

              <div className="relative">
                <i className="fa-solid fa-lock absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs sm:text-sm"></i>
                <input
                  type="password"
                  value={form.password}
                  onChange={set("password")}
                  placeholder={t("Password", "ពាក្យសម្ងាត់")}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className="w-full h-10 sm:h-11 bg-transparent border border-[#3b3b3b] rounded-lg px-9 text-xs sm:text-sm focus:outline-none focus:border-[#6e957e] transition"
                />
              </div>
              {mode !== "login" && <p className="text-[11px] sm:text-xs text-gray-400 -mt-2">{t("At least 15 characters. A long sentence is a good password.", "យ៉ាងតិច ១៥ តួអក្សរ។ ប្រយោគវែងគឺជាពាក្យសម្ងាត់ល្អ។")}</p>}

              {notice && !error && <p role="status" data-testid="login-notice" className="text-amber-300 text-[11px] sm:text-xs">{notice}</p>}
              {error && <p role="alert" className="text-red-400 text-[11px] sm:text-xs">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full mt-2 bg-[#6e957e] text-[#0d0d0d] text-xs sm:text-sm py-2.5 rounded-lg font-semibold hover:bg-[#7da88d] transition disabled:opacity-60"
              >
                {busy
                  ? "…"
                  : mode === "login"
                  ? t("Log In", "ចូលគណនី")
                  : t("Create Account", "បង្កើតគណនី")}
              </button>
            </form>

            <GoogleSignIn
              onCredential={onGoogle}
              text={mode === "login" ? "signin_with" : "signup_with"}
              label={t("or", "ឬ")}
            />
          </div>

          <div className="hidden md:block md:w-1/2">
            <img
              src="https://i.pinimg.com/1200x/a4/56/84/a456849c8a44dde3e65a0821a0dce138.jpg"
              alt="login-banner"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;