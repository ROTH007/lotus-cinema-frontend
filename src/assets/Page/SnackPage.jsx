import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ShoppingBag,
  Ticket,
  Popcorn,
  Store,
  X,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { ConcessionsAPI } from "../../api/client";
import { SNACK_CATEGORIES, inCategory, isCombo, money } from "../Snacks/snackConfig";
import { useSnackCart } from "../Snacks/snackCart";
import SnackCard from "../Snacks/SnackCard";
import ComboCard from "../Snacks/ComboCard";
import OrderSummary from "../Snacks/OrderSummary";

// Snacks page — menu comes from the backend (GET /api/concessions).
// The cart is a selection only; it is ordered and paid together with a
// movie booking (see Snacks/snackCart.js).
function SnackPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const [menu, setMenu] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [tab, setTab] = useState("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const { cart, add, decrement, remove, clear, prune } = useSnackCart();

  const load = useCallback(() => {
    setStatus("loading");
    ConcessionsAPI.list()
      .then((items) => {
        setMenu(items);
        prune(items);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, [prune]);

  useEffect(() => {
    load();
  }, [load]);

  // close the mobile sheet with Escape
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e) => e.key === "Escape" && setSheetOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  const combos = menu.filter(isCombo);
  const gridItems = menu.filter((m) => !isCombo(m) && inCategory(m, tab));
  const showCombos = tab === "all" || tab === "combos";
  const countFor = (key) => menu.filter((m) => inCategory(m, key)).length;

  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ item: menu.find((m) => m.id === Number(id)), qty }))
    .filter((l) => l.item);
  const count = lines.reduce((a, l) => a + l.qty, 0);
  const subtotal = Math.round(lines.reduce((a, l) => a + l.item.price * l.qty, 0) * 100) / 100;

  // three distinct photos for the hero collage, taken from the real menu
  const heroImages = [];
  for (const cat of ["POPCORN", "DRINK", "SNACK", "COMBO"]) {
    const hit = menu.find((m) => m.category === cat && m.image && !heroImages.includes(m.image));
    if (hit && heroImages.length < 3) heroImages.push(hit.image);
  }

  const tabLabel = SNACK_CATEGORIES.find((c) => c.key === tab);
  const explore = () => menuRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const goToShowtimes = () => {
    setSheetOpen(false);
    navigate("/");
  };

  const summaryProps = {
    lines,
    subtotal,
    onAdd: add,
    onDecrement: decrement,
    onRemove: remove,
    onClear: clear,
    onContinue: goToShowtimes,
  };

  return (
    <div className="bg-[#0D0D0D] text-white min-h-screen pt-16">
      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(220,38,38,0.16),transparent_55%)]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-red-600/40 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-16 grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div>
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm uppercase tracking-[0.25em] text-red-500 mb-3">
              <Sparkles className="w-4 h-4" />
              {t("Lotus Snack Bar", "បារអាហារសម្រន់ Lotus")}
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight mb-4">
              {t("Make Movie Night ", "ធ្វើឲ្យរាត្រីភាពយន្ត")}
              <span className="text-red-500">{t("Better", "កាន់តែល្អ")}</span>
            </h1>
            <p className="text-base sm:text-lg text-gray-400 mb-6 max-w-md">
              {t(
                "Your favorite movie snacks are just a click away.",
                "អាហារសម្រន់ភាពយន្តដែលអ្នកចូលចិត្ត គ្រាន់តែចុចមួយដងប៉ុណ្ណោះ។"
              )}
            </p>
            <button
              type="button"
              onClick={explore}
              className="inline-flex items-center gap-2 bg-red-600 text-white font-semibold rounded-xl px-6 py-3 hover:bg-red-700 active:scale-95 transition shadow-[0_8px_30px_rgba(220,38,38,0.25)]"
            >
              {t("Explore Snacks", "ស្វែងរកអាហារសម្រន់")}
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* photo collage: 3 small tiles on mobile, tall + 2 stacked on desktop */}
          <div className="grid grid-cols-3 lg:grid-cols-2 lg:grid-rows-2 gap-3 h-28 sm:h-40 lg:h-[380px]">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`rounded-2xl overflow-hidden bg-[#1A1A1A] border border-red-600/20 ${
                  i === 0 ? "lg:row-span-2" : ""
                } ${status === "loading" ? "animate-pulse" : ""}`}
              >
                {heroImages[i] ? (
                  <img src={heroImages[i]} alt="" className="w-full h-full object-cover" />
                ) : (
                  status !== "loading" && (
                    <div className="w-full h-full flex items-center justify-center">
                      <Popcorn className="w-10 h-10 text-red-500/40" />
                    </div>
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Category tabs (sticky under the navbar) ---------------- */}
      <div
        ref={menuRef}
        className="sticky top-16 z-30 bg-[#0D0D0D]/90 backdrop-blur border-b border-white/5 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex gap-2 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SNACK_CATEGORIES.map((c) => {
              const active = tab === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setTab(c.key)}
                  className={`flex-none inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold border transition ${
                    active
                      ? "bg-red-600 text-white border-red-600"
                      : "bg-[#1A1A1A] text-gray-300 border-white/10 hover:border-red-600/50 hover:text-white"
                  }`}
                >
                  {t(c.en, c.km)}
                  {status === "ready" && (
                    <span
                      className={`text-xs rounded-full px-1.5 ${
                        active ? "bg-[#0D0D0D]/15" : "bg-white/5 text-gray-500"
                      }`}
                    >
                      {countFor(c.key)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ---------------- Products + order summary ---------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-10 grid lg:grid-cols-[1fr_340px] gap-8 items-start">
        <div className="min-w-0 space-y-10">
          {status === "loading" && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-[#1A1A1A] rounded-2xl h-64 animate-pulse" />
              ))}
            </div>
          )}

          {status === "error" && (
            <div className="bg-[#1A1A1A] rounded-2xl p-8 text-center border border-white/5">
              <p className="text-gray-300 mb-4">
                {t("We couldn't load the snack menu.", "មិនអាចផ្ទុកម៉ឺនុយអាហារបានទេ។")}
              </p>
              <button
                type="button"
                onClick={load}
                className="inline-flex items-center gap-2 bg-red-600 text-white font-semibold rounded-lg px-4 py-2 hover:bg-red-700 transition"
              >
                <RefreshCw className="w-4 h-4" />
                {t("Try again", "ព្យាយាមម្តងទៀត")}
              </button>
            </div>
          )}

          {status === "ready" && showCombos && combos.length > 0 && (
            <section>
              <SectionTitle
                title={t("Featured Combo Deals", "ឈុតពិសេស")}
                subtitle={t("Popcorn and drinks, bundled together.", "ពោតលីង និងភេសជ្ជៈ រួមក្នុងឈុតតែមួយ។")}
              />
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                {combos.map((item) => (
                  <ComboCard
                    key={item.id}
                    item={item}
                    qty={cart[item.id] || 0}
                    onAdd={() => add(item.id)}
                    onDecrement={() => decrement(item.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {status === "ready" && tab !== "combos" && (
            <section>
              <SectionTitle
                title={
                  tab === "all"
                    ? t("Popcorn, Drinks & Snacks", "ពោតលីង ភេសជ្ជៈ និងអាហារសម្រន់")
                    : t(tabLabel.en, tabLabel.km)
                }
              />
              {gridItems.length ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                  {gridItems.map((item) => (
                    <SnackCard
                      key={item.id}
                      item={item}
                      qty={cart[item.id] || 0}
                      onAdd={() => add(item.id)}
                      onDecrement={() => decrement(item.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-[#1A1A1A] rounded-2xl p-10 text-center border border-dashed border-white/10">
                  <Popcorn className="w-10 h-10 text-red-500/50 mx-auto mb-3" />
                  <p className="text-gray-400">
                    {t(
                      `No ${tabLabel.en.toLowerCase()} on the menu yet — check back soon.`,
                      `មិនទាន់មាន${tabLabel.km}នៅក្នុងម៉ឺនុយនៅឡើយទេ — សូមត្រឡប់មកវិញឆាប់ៗ។`
                    )}
                  </p>
                </div>
              )}
            </section>
          )}
        </div>

        {/* desktop order summary */}
        <aside className="hidden lg:block sticky top-[136px] bg-[#1A1A1A] rounded-2xl p-5 border border-red-600/20 shadow-[0_10px_40px_rgba(0,0,0,0.4)]">
          <OrderSummary {...summaryProps} />
        </aside>
      </div>

      {/* ---------------- How to collect ---------------- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        <div className="bg-[#1A1A1A] rounded-3xl border border-white/5 p-6 sm:p-8">
          <SectionTitle title={t("How to collect your snacks", "របៀបទទួលអាហាររបស់អ្នក")} />
          <ol className="grid md:grid-cols-3 gap-4">
            {[
              {
                icon: ShoppingBag,
                en: ["Pick your snacks", "Add popcorn, drinks and combos to your order on this page."],
                km: ["ជ្រើសរើសអាហារ", "បន្ថែមពោតលីង ភេសជ្ជៈ និងឈុត ទៅក្នុងការកម្មង់របស់អ្នកនៅទំព័រនេះ។"],
              },
              {
                icon: Ticket,
                en: [
                  "Book your seats",
                  "Choose a movie and showtime. Your snacks are added to the booking and paid together with your ticket.",
                ],
                km: [
                  "កក់កៅអី",
                  "ជ្រើសរើសភាពយន្ត និងម៉ោងបញ្ចាំង។ អាហាររបស់អ្នកត្រូវបានបន្ថែមទៅក្នុងការកក់ ហើយបង់ប្រាក់រួមជាមួយសំបុត្រ។",
                ],
              },
              {
                icon: Store,
                en: ["Collect at the counter", "Show your e-ticket at the Lotus snack counter when you arrive."],
                km: ["ទទួលនៅបញ្ជរ", "បង្ហាញសំបុត្រអេឡិចត្រូនិករបស់អ្នកនៅបញ្ជរអាហារ Lotus នៅពេលអ្នកមកដល់។"],
              },
            ].map((s, i) => (
              <li key={i} className="flex gap-4 bg-[#0D0D0D] rounded-2xl p-5 border border-white/5">
                <span className="flex-none w-10 h-10 rounded-full bg-red-600/15 text-red-500 flex items-center justify-center">
                  <s.icon className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-semibold text-white mb-1">
                    <span className="text-red-500 mr-1">{i + 1}.</span>
                    {t(s.en[0], s.km[0])}
                  </p>
                  <p className="text-sm text-gray-400 leading-relaxed">{t(s.en[1], s.km[1])}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- Mobile cart bar (sticks to the bottom, stops above the footer) ---------------- */}
      {count > 0 && (
        <div className="lg:hidden sticky bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 bg-[#0D0D0D]/95 backdrop-blur border-t border-red-600/30">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="w-full flex items-center justify-between gap-3 bg-red-600 text-white rounded-xl px-4 py-3 font-semibold active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-2">
              <span className="bg-[#0D0D0D] text-red-500 text-xs rounded-full w-6 h-6 flex items-center justify-center">
                {count}
              </span>
              {t("View order", "មើលការកម្មង់")}
            </span>
            <span>{money(subtotal)}</span>
          </button>
        </div>
      )}

      {/* ---------------- Mobile order sheet ---------------- */}
      {sheetOpen && (
        <div className="lg:hidden fixed inset-0 z-[60] flex items-end bg-black/70" onClick={() => setSheetOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-h-[85vh] overflow-y-auto bg-[#1A1A1A] rounded-t-3xl border-t border-red-600/30 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end -mt-1 mb-1">
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label={t("Close", "បិទ")}
                className="p-1.5 text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <OrderSummary {...summaryProps} />
          </div>
        </div>
      )}
    </div>
  );
}

function SectionTitle({ title, subtitle }) {
  return (
    <div className="mb-5">
      <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
        <span className="w-1.5 h-7 rounded-full bg-red-600" />
        {title}
      </h2>
      {subtitle && <p className="text-sm text-gray-400 mt-1 ml-[18px]">{subtitle}</p>}
    </div>
  );
}

export default SnackPage;
