import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BadgePercent, Copy, Armchair, CreditCard, Gift, Popcorn, ArrowRight, Tag, Loader2 } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { ConcessionsAPI, OffersAPI } from "../../api/client";
import { OFFER_TABS } from "../Offers/offerUtils";
import OfferCard, { NOW_SHOWING_LINK } from "../Offers/OfferCard";
import FeaturedOffer from "../Offers/FeaturedOffer";
import { isCombo, comboContents, money } from "../Snacks/snackConfig";

// Offers & Promotions, managed in Manager → Offers. GET /api/offers returns only
// the offers that are switched on and inside their dates (Cambodia days), and
// includes a code only while the offer's coupon is valid.
function OffersPage() {
  const { t, isKhmer } = useLanguage();
  const [tab, setTab] = useState("all");
  const [combos, setCombos] = useState([]);
  const [offers, setOffers] = useState(null); // null while loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    OffersAPI.list()
      .then((r) => setOffers(r.offers || []))
      .catch(() => {
        setFailed(true);
        setOffers([]);
      });
  }, []);

  const active = offers || [];
  const featured = active.find((o) => o.featured) || null;
  const rest = active.filter((o) => o !== featured);

  // a tab is shown only if it has offers
  const tabs = OFFER_TABS.filter((x) => x.key === "all" || rest.some((o) => o.category === x.key));
  const current = tabs.some((x) => x.key === tab) ? tab : "all";
  const shown = current === "all" ? rest : rest.filter((o) => o.category === current);
  const countFor = (key) => (key === "all" ? rest.length : rest.filter((o) => o.category === key).length);

  // real snack combos from the menu (ticket + snack bundles don't exist yet)
  useEffect(() => {
    ConcessionsAPI.list()
      .then((items) => setCombos(items.filter(isCombo)))
      .catch(() => setCombos([]));
  }, []);

  return (
    <div className="bg-[#0D0D0D] text-white min-h-screen pt-16 md:pt-[108px]">
      {/* ---------------- Header banner ---------------- */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(220,38,38,0.18),transparent_55%)]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-red-600/40 to-transparent" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <p className="inline-flex items-center gap-2 text-xs sm:text-sm uppercase tracking-[0.25em] text-red-500 mb-3">
            <BadgePercent className="w-4 h-4" />
            {t("Lotus Cinema deals", "ការផ្តល់ជូនរបស់ Lotus Cinema")}
          </p>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight mb-3">
            {t("Offers & ", "ការផ្តល់ជូន និង")}
            <span className="text-red-500">{t("Promotions", "ការប្រូម៉ូសិន")}</span>
          </h1>
          <p className="text-gray-400 max-w-xl">
            {t(
              "Copy a code, pick your seats, and enter it on the Payment step.",
              "ចម្លងកូដ ជ្រើសកៅអី ហើយបញ្ចូលវានៅជំហានទូទាត់។"
            )}
          </p>
        </div>
      </section>

      {!offers ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-red-500" />
        </div>
      ) : active.length === 0 ? (
        /* ---------------- Empty state ---------------- */
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="bg-[#1A1A1A] border border-white/5 rounded-3xl px-6 py-14 text-center">
            <Tag className="w-10 h-10 text-red-500/60 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">
              {failed ? t("We couldn't load the offers", "យើងមិនអាចផ្ទុកការផ្តល់ជូនបានទេ") : t("No offers right now", "មិនមានការផ្តល់ជូនទេពេលនេះ")}
            </h2>
            <p className="text-gray-400 mb-6">
              {failed
                ? t("Please try again later. You can still book your seats today.", "សូមព្យាយាមម្តងទៀតពេលក្រោយ។ អ្នកនៅតែអាចកក់កៅអីថ្ងៃនេះបាន។")
                : t("Check back soon. You can still book your seats today.", "សូមត្រឡប់មកវិញឆាប់ៗ។ អ្នកនៅតែអាចកក់កៅអីថ្ងៃនេះបាន។")}
            </p>
            <Link
              to={NOW_SHOWING_LINK}
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl px-6 py-3 transition"
            >
              {t("Book now", "កក់ឥឡូវ")}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* ---------------- Featured offer ---------------- */}
          {featured && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10">
              <FeaturedOffer offer={featured} />
            </section>
          )}

          {/* ---------------- Filter tabs (sticky under the navbar) ---------------- */}
          {rest.length > 0 && (
            <>
              <div className="sticky top-16 md:top-[108px] z-30 bg-[#0D0D0D]/90 backdrop-blur border-b border-white/5 mt-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div role="tablist" className="flex gap-2 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {tabs.map((x) => {
                      const on = current === x.key;
                      return (
                        <button
                          key={x.key}
                          type="button"
                          role="tab"
                          aria-selected={on}
                          onClick={() => setTab(x.key)}
                          className={`flex-none inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold border transition ${
                            on
                              ? "bg-red-600 text-white border-red-600"
                              : "bg-[#1A1A1A] text-gray-300 border-white/10 hover:border-red-600/50 hover:text-white"
                          }`}
                        >
                          {t(x.en, x.km)}
                          <span className={`text-xs rounded-full px-1.5 ${on ? "bg-black/15" : "bg-white/5 text-gray-500"}`}>
                            {countFor(x.key)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ---------------- Offer cards ---------------- */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {shown.map((o) => (
                    <OfferCard key={o.id} offer={o} />
                  ))}
                </div>
              </section>
            </>
          )}
        </>
      )}

      {/* ---------------- Snack combos (real menu items) ---------------- */}
      {combos.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <SectionTitle
            title={t("Snack combos", "ឈុតអាហារសម្រន់")}
            subtitle={t(
              "Combos from our snack menu. Add them on the Snacks page or during booking.",
              "ឈុតពីម៉ឺនុយអាហារសម្រន់របស់យើង។ បន្ថែមវានៅទំព័រអាហារសម្រន់ ឬពេលកក់។"
            )}
          />
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {combos.map((c) => (
              <article key={c.id} className="flex gap-4 bg-[#1A1A1A] border border-white/5 rounded-2xl p-4">
                <div className="w-24 h-24 flex-none rounded-xl overflow-hidden bg-[#0D0D0D] flex items-center justify-center">
                  {c.image ? (
                    <img src={c.image} alt="" loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <Popcorn className="w-8 h-8 text-red-500/50" />
                  )}
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <h3 className="font-bold text-white">{isKhmer && c.nameKm ? c.nameKm : c.name}</h3>
                  <ul className="text-xs text-gray-400 mt-1 space-y-0.5">
                    {comboContents(c.description).map((line) => (
                      <li key={line}>• {line}</li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                    <span className="text-lg font-bold text-red-500">{money(c.price)}</span>
                    <Link
                      to="/snacks"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-gray-300 hover:text-white transition"
                    >
                      {t("Add on Snacks page", "បន្ថែមនៅទំព័រអាហារ")}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ---------------- How to use it ---------------- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-[#1A1A1A] rounded-3xl border border-white/5 p-6 sm:p-8">
          <SectionTitle title={t("How to use a code", "របៀបប្រើកូដ")} />
          <ol className="grid md:grid-cols-3 gap-4">
            {[
              { icon: Copy, en: ["Copy the code", "Tap Copy on an offer above."], km: ["ចម្លងកូដ", "ចុច ចម្លង លើការផ្តល់ជូនខាងលើ។"] },
              {
                icon: Armchair,
                en: ["Pick your seats", "Choose a movie and showtime, then pick your seats."],
                km: ["ជ្រើសកៅអី", "ជ្រើសភាពយន្ត និងម៉ោងបញ្ចាំង រួចជ្រើសកៅអីរបស់អ្នក។"],
              },
              {
                icon: CreditCard,
                en: ["Enter it on the Payment step", "Paste the code in the promo box before you pay."],
                km: ["បញ្ចូលវានៅជំហានទូទាត់", "បិទភ្ជាប់កូដក្នុងប្រអប់ប្រូម៉ូសិន មុនពេលបង់ប្រាក់។"],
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

      {/* ---------------- Terms note ---------------- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <p className="flex gap-2 text-xs text-gray-500 leading-relaxed border-t border-white/5 pt-6">
          <Gift className="w-4 h-4 flex-none text-gray-600" />
          {t(
            "One promo code per booking. Codes take a percentage off seats and snacks in that booking and are checked at payment. Offers and dates may change.",
            "កូដប្រូម៉ូសិនមួយសម្រាប់ការកក់មួយ។ កូដបញ្ចុះតម្លៃជាភាគរយលើកៅអី និងអាហារសម្រន់ក្នុងការកក់នោះ ហើយត្រូវបានពិនិត្យនៅពេលទូទាត់។ ការផ្តល់ជូន និងកាលបរិច្ឆេទអាចផ្លាស់ប្តូរ។"
          )}
        </p>
      </section>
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

export default OffersPage;
