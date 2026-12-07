// Manager → Offers tab: create, edit, switch on/off and delete the offers shown
// on the public Offers page, plus the promo codes (coupons) that offers can use.
//
// An offer may be tied to a coupon. The public page shows the coupon's code and
// "NN% OFF" only while that coupon is valid (on, and inside its dates).
// An offer with no coupon is information only.
// Dates are whole days, Cambodia time; empty = no limit.
import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, Check, X, Star, Tag, Ticket, Popcorn, Gift, BadgePercent } from "lucide-react";
import { OffersAPI, CouponsAPI, assetUrl } from "../../api/client";
import { Thumb, Switch, StatusBadge, ImageField } from "./ManagerShared";
import { statusOf, inputCls, useImageField, dayRange } from "./managerUtils";

const CATEGORIES = [
  { key: "tickets", icon: Ticket, en: "Tickets", km: "សំបុត្រ" },
  { key: "snacks", icon: Popcorn, en: "Snacks", km: "អាហារសម្រន់" },
  { key: "combos", icon: Gift, en: "Combos", km: "ឈុត" },
];

// valid | off | not_started | expired — the same rule the server uses
function couponState(c, today) {
  if (!c.isActive) return "off";
  if (c.startAt && c.startAt > today) return "not_started";
  if (c.endAt && c.endAt < today) return "expired";
  return "valid";
}
const COUPON_STATE = {
  valid: { en: "valid", km: "ប្រើបាន", cls: "text-green-400" },
  off: { en: "off", km: "បិទ", cls: "text-gray-500" },
  not_started: { en: "not started", km: "មិនទាន់ចាប់ផ្តើម", cls: "text-blue-300" },
  expired: { en: "expired", km: "ផុតកំណត់", cls: "text-amber-400" },
  missing: { en: "missing", km: "បាត់", cls: "text-red-400" },
};

/* ======================= Offer form ======================= */

const EMPTY_OFFER = {
  title: "", titleKm: "", description: "", descriptionKm: "", terms: "", termsKm: "", category: "tickets",
  discountLabel: "", couponId: "", isFeatured: false, isActive: true, startAt: "", endAt: "", sortOrder: 0,
};

function OfferForm({ t, initial, coupons, today, onCancel, onSaved }) {
  const [f, setF] = useState(() => ({
    ...EMPTY_OFFER,
    ...(initial || {}),
    couponId: initial?.couponId ? String(initial.couponId) : "",
    startAt: initial?.startAt || "",
    endAt: initial?.endAt || "",
  }));
  const img = useImageField(initial?.imageUrl || "", t);
  const [err, setErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const chosen = coupons?.find((c) => String(c.id) === f.couponId);
  const chosenState = chosen ? couponState(chosen, today) : null;

  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    if (!f.title.trim()) return setErr(t("Title is required.", "ត្រូវការចំណងជើង។"));
    if (f.startAt && f.endAt && f.endAt < f.startAt) return setErr(t("End date is before the start date.", "ថ្ងៃបញ្ចប់មុនថ្ងៃចាប់ផ្តើម។"));
    if (!img.ready) return setErr(t("The image URL must load in the preview first.", "URL រូបភាពត្រូវផ្ទុកក្នុងការមើលជាមុនសិន។"));
    setSaving(true);
    try {
      const body = {
        title: f.title.trim(), titleKm: f.titleKm.trim(),
        description: f.description.trim(), descriptionKm: f.descriptionKm.trim(),
        terms: f.terms.trim(), termsKm: f.termsKm.trim(),
        category: f.category, discountLabel: f.discountLabel.trim(),
        couponId: f.couponId ? Number(f.couponId) : null,
        isFeatured: f.isFeatured, isActive: f.isActive,
        startAt: f.startAt || null, endAt: f.endAt || null,
        sortOrder: Number(f.sortOrder) || 0,
        imageUrl: await img.resolve(),
      };
      const res = initial?.id ? await OffersAPI.update(initial.id, body) : await OffersAPI.create(body);
      onSaved(res.offer, initial?.id ? "updated" : "created");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  };

  const textarea = `${inputCls} min-h-[72px]`;

  return (
    <form onSubmit={save} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4" aria-label={t("Offer form", "ទម្រង់ការផ្តល់ជូន")}>
      <h3 className="font-bold">{initial?.id ? t("Edit offer", "កែការផ្តល់ជូន") : t("New offer", "ការផ្តល់ជូនថ្មី")}</h3>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs text-gray-400">{t("Title", "ចំណងជើង")} *</span>
            <input className={inputCls} value={f.title} onChange={set("title")} maxLength={120} name="title" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Title in Khmer", "ចំណងជើងជាភាសាខ្មែរ")}</span>
            <input className={inputCls} value={f.titleKm} onChange={set("titleKm")} maxLength={120} name="titleKm" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Description", "ការពិពណ៌នា")}</span>
            <textarea className={textarea} value={f.description} onChange={set("description")} maxLength={1000} name="description" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Description in Khmer", "ការពិពណ៌នាជាភាសាខ្មែរ")}</span>
            <textarea className={textarea} value={f.descriptionKm} onChange={set("descriptionKm")} maxLength={1000} name="descriptionKm" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Terms", "លក្ខខណ្ឌ")}</span>
            <textarea className={textarea} value={f.terms} onChange={set("terms")} maxLength={1000} name="terms" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-400">{t("Terms in Khmer", "លក្ខខណ្ឌជាភាសាខ្មែរ")}</span>
            <textarea className={textarea} value={f.termsKm} onChange={set("termsKm")} maxLength={1000} name="termsKm" />
          </label>
          <p className="text-[11px] text-gray-500 -mt-2">{t("If a Khmer text is empty, the English text is shown to Khmer visitors.", "បើអត្ថបទខ្មែរទទេ អ្នកទស្សនាខ្មែរនឹងឃើញអត្ថបទអង់គ្លេស។")}</p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-400">{t("Category", "ប្រភេទ")}</span>
              <select className={inputCls} value={f.category} onChange={set("category")} name="category">
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{t(c.en, c.km)}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-400">{t("Coupon", "គូប៉ុង")}</span>
              <select className={inputCls} value={f.couponId} onChange={set("couponId")} name="coupon">
                <option value="">{t("None (information only)", "គ្មាន (ព័ត៌មានតែប៉ុណ្ណោះ)")}</option>
                {(coupons || []).map((c) => {
                  const st = couponState(c, today);
                  return (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.pct}%{st !== "valid" ? ` (${COUPON_STATE[st].en})` : ""}
                    </option>
                  );
                })}
              </select>
            </label>
          </div>
          {chosen && chosenState !== "valid" && (
            <p className="text-[11px] text-amber-400 -mt-2" role="note">
              {t(
                `This coupon is ${COUPON_STATE[chosenState].en}, so the offer will show without a code until it is valid.`,
                `គូប៉ុងនេះ${COUPON_STATE[chosenState].km} ដូច្នេះការផ្តល់ជូននឹងបង្ហាញដោយគ្មានកូដ រហូតដល់វាប្រើបាន។`
              )}
            </p>
          )}
          <p className="text-[11px] text-gray-500 -mt-2">
            {t(
              "With a valid coupon, the page shows its code and \"NN% OFF\". Add or change coupons in the Coupons tab.",
              "ជាមួយគូប៉ុងដែលប្រើបាន ទំព័របង្ហាញកូដ និង \"NN% OFF\"។ បន្ថែម ឬកែគូប៉ុងក្នុងផ្ទាំងគូប៉ុង។"
            )}
          </p>

          <label className="block">
            <span className="text-xs text-gray-400">{t("Badge text (when there is no valid coupon)", "អក្សរស្លាក (ពេលគ្មានគូប៉ុងប្រើបាន)")}</span>
            <input className={inputCls} value={f.discountLabel} onChange={set("discountLabel")} maxLength={30} name="discountLabel" placeholder="Free popcorn" />
          </label>

          <ImageField t={t} img={img} label={t("Image (optional)", "រូបភាព (ស្រេចចិត្ត)")} hint={t("Without an image the card shows a dark placeholder.", "បើគ្មានរូបភាព កាតបង្ហាញផ្ទៃងងឹត។")} />

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-400">{t("Start date", "ថ្ងៃចាប់ផ្តើម")}</span>
              <input type="date" className={`${inputCls} [color-scheme:dark]`} value={f.startAt} onChange={set("startAt")} name="start" />
            </label>
            <label className="block">
              <span className="text-xs text-gray-400">{t("End date", "ថ្ងៃបញ្ចប់")}</span>
              <input type="date" className={`${inputCls} [color-scheme:dark]`} value={f.endAt} onChange={set("endAt")} name="end" min={f.startAt || undefined} />
            </label>
          </div>
          <p className="text-[11px] text-gray-500 -mt-2">{t("Leave empty for no limit. Dates are whole days, Cambodia time.", "ទុកទទេ បើគ្មានកំណត់។ ថ្ងៃគិតពេញមួយថ្ងៃ ម៉ោងកម្ពុជា។")}</p>

          <div className="flex flex-wrap items-center gap-6">
            <label className="block w-28">
              <span className="text-xs text-gray-400">{t("Sort order", "លំដាប់")}</span>
              <input type="number" min={0} max={9999} className={inputCls} value={f.sortOrder} onChange={set("sortOrder")} name="sort" />
            </label>
            <div className="flex items-center gap-2 pt-4">
              <Switch on={f.isFeatured} onChange={(v) => setF((x) => ({ ...x, isFeatured: v }))} label={t("Featured", "ពិសេស")} />
              <span className="text-sm">{t("Featured", "ពិសេស")}</span>
            </div>
            <div className="flex items-center gap-2 pt-4">
              <Switch on={f.isActive} onChange={(v) => setF((x) => ({ ...x, isActive: v }))} label={t("Active", "សកម្ម")} />
              <span className="text-sm">{f.isActive ? t("Active", "សកម្ម") : t("Off", "បិទ")}</span>
            </div>
          </div>
          {f.isFeatured && <p className="text-[11px] text-gray-500 -mt-2">{t("Only one offer is featured: this one replaces the current featured offer.", "មានតែការផ្តល់ជូនមួយប៉ុណ្ណោះដែលពិសេស៖ ការផ្តល់ជូននេះជំនួសការផ្តល់ជូនពិសេសបច្ចុប្បន្ន។")}</p>}
        </div>
      </div>

      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="flex items-center gap-1.5 text-xs font-semibold bg-gray-800 text-gray-300 hover:text-white px-4 py-2 rounded-lg">
          <X className="w-3.5 h-3.5" /> {t("Cancel", "បោះបង់")}
        </button>
        <button type="submit" disabled={saving || !img.ready} className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          {t("Save offer", "រក្សាទុកការផ្តល់ជូន")}
        </button>
      </div>
    </form>
  );
}

/* ======================= Offers list ======================= */

function OffersPanel({ t, coupons, today }) {
  const [offers, setOffers] = useState(null);
  const [editing, setEditing] = useState(null); // null | {} (new) | offer
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = useCallback(
    () =>
      OffersAPI.all()
        .then((r) => setOffers(r.offers))
        .catch((e) => {
          setOffers([]);
          setMsg({ ok: false, text: e.message });
        }),
    []
  );
  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (o) => {
    setBusy(o.id);
    setMsg(null);
    try {
      await OffersAPI.update(o.id, { ...o, isActive: !o.isActive });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (o) => {
    if (!confirm(t(`Delete the offer "${o.title}"? This can't be undone.`, `លុបការផ្តល់ជូន "${o.title}"? មិនអាចត្រឡប់វិញបានទេ។`))) return;
    setBusy(o.id);
    setMsg(null);
    try {
      await OffersAPI.remove(o.id);
      await load();
      setMsg({ ok: true, text: t("Offer deleted.", "បានលុបការផ្តល់ជូន។") });
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {editing && (
        <OfferForm
          t={t}
          initial={editing.id ? editing : null}
          coupons={coupons}
          today={today}
          onCancel={() => setEditing(null)}
          onSaved={async (_o, how) => {
            setEditing(null);
            await load();
            setMsg({ ok: true, text: how === "created" ? t("Offer created.", "បានបង្កើតការផ្តល់ជូន។") : t("Offer updated.", "បានកែការផ្តល់ជូន។") });
          }}
        />
      )}

      <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold">{t("Offers & Promotions", "ការផ្តល់ជូន និងការប្រូម៉ូសិន")}</h3>
            <p className="text-xs text-gray-400 mt-1">
              {t(
                "Shown on the Offers page while they are on and today is inside their dates. One offer can be featured at the top.",
                "បង្ហាញលើទំព័រការផ្តល់ជូន ពេលវាបើក ហើយថ្ងៃនេះនៅក្នុងកាលបរិច្ឆេទ។ ការផ្តល់ជូនមួយអាចជាពិសេសនៅខាងលើ។"
              )}
            </p>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setMsg(null);
                setEditing({});
              }}
              className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> {t("Add offer", "បន្ថែមការផ្តល់ជូន")}
            </button>
          )}
        </div>

        {msg && <p role="status" className={`text-xs mb-3 ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</p>}

        {!offers ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-red-500" />
          </div>
        ) : offers.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <Tag className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">{t("No offers yet. The Offers page shows \"No offers right now\".", "មិនទាន់មានការផ្តល់ជូន។ ទំព័រការផ្តល់ជូនបង្ហាញ \"មិនមានការផ្តល់ជូនទេពេលនេះ\"។")}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {offers.map((o) => {
              const cat = CATEGORIES.find((c) => c.key === o.category) || CATEGORIES[0];
              const cs = o.couponState ? COUPON_STATE[o.couponState] : null;
              return (
                <li key={o.id} data-offer-id={o.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 bg-gray-950/60 border border-gray-800 rounded-xl p-2">
                  <Thumb src={assetUrl(o.imageUrl)} className="w-24 sm:w-36 aspect-[16/9]" fallback={<cat.icon className="w-6 h-6 text-red-500/50" />} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{o.title}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <StatusBadge t={t} status={statusOf(o, today)} />
                      {o.isFeatured && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide rounded-full px-2 py-0.5 bg-red-600 text-white">
                          <Star className="w-3 h-3 fill-white" /> {t("Featured", "ពិសេស")}
                        </span>
                      )}
                      <span className="text-[10px] uppercase tracking-wide text-gray-400 border border-gray-700 rounded-full px-2 py-0.5">{t(cat.en, cat.km)}</span>
                      {o.couponId ? (
                        <span className="text-[10px] font-mono border border-gray-700 rounded-full px-2 py-0.5">
                          {o.couponCode} · {o.couponPct}% · <span className={cs?.cls}>{cs ? t(cs.en, cs.km) : ""}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-gray-500 border border-dashed border-gray-700 rounded-full px-2 py-0.5">{t("No coupon", "គ្មានគូប៉ុង")}</span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {dayRange(t, o)} · {t("order", "លំដាប់")} {o.sortOrder}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2 w-full sm:w-auto sm:ml-auto border-t border-gray-800 pt-2 sm:border-0 sm:pt-0">
                    <Switch on={o.isActive} disabled={busy === o.id} onChange={() => toggle(o)} label={t(`Active: ${o.title}`, `សកម្ម៖ ${o.title}`)} />
                    <button type="button" onClick={() => { setMsg(null); setEditing(o); }} aria-label={t(`Edit ${o.title}`, `កែ ${o.title}`)} className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button type="button" disabled={busy === o.id} onClick={() => remove(o)} aria-label={t(`Delete ${o.title}`, `លុប ${o.title}`)} className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white hover:bg-red-600 disabled:opacity-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ======================= Coupons ======================= */

const EMPTY_COUPON = { code: "", pct: 10, isActive: true, startAt: "", endAt: "" };

function CouponForm({ t, initial, onCancel, onSaved }) {
  const [f, setF] = useState(() => ({ ...EMPTY_COUPON, ...(initial || {}), startAt: initial?.startAt || "", endAt: initial?.endAt || "" }));
  const [err, setErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    if (!/^[A-Za-z0-9]{3,20}$/.test(f.code.trim())) return setErr(t("Code must be 3 to 20 letters or digits.", "កូដត្រូវមាន 3 ដល់ 20 អក្សរ ឬលេខ។"));
    const pct = Number(f.pct);
    if (!Number.isInteger(pct) || pct < 1 || pct > 100) return setErr(t("Discount must be a whole number from 1 to 100.", "ការបញ្ចុះតម្លៃត្រូវជាចំនួនគត់ពី 1 ដល់ 100។"));
    if (f.startAt && f.endAt && f.endAt < f.startAt) return setErr(t("End date is before the start date.", "ថ្ងៃបញ្ចប់មុនថ្ងៃចាប់ផ្តើម។"));
    setSaving(true);
    try {
      const body = { code: f.code.trim().toUpperCase(), pct, isActive: f.isActive, startAt: f.startAt || null, endAt: f.endAt || null };
      const res = initial?.id ? await CouponsAPI.update(initial.id, body) : await CouponsAPI.create(body);
      onSaved(res.coupon, initial?.id ? "updated" : "created");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4" aria-label={t("Coupon form", "ទម្រង់គូប៉ុង")}>
      <h3 className="font-bold">{initial?.id ? t("Edit coupon", "កែគូប៉ុង") : t("New coupon", "គូប៉ុងថ្មី")}</h3>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-xs text-gray-400">{t("Code", "កូដ")} *</span>
          <input className={`${inputCls} font-mono uppercase`} value={f.code} onChange={(e) => setF((x) => ({ ...x, code: e.target.value.toUpperCase() }))} maxLength={20} name="code" placeholder="SUMMER10" />
        </label>
        <label className="block">
          <span className="text-xs text-gray-400">{t("Discount %", "បញ្ចុះតម្លៃ %")} *</span>
          <input type="number" min={1} max={100} className={inputCls} value={f.pct} onChange={set("pct")} name="pct" />
        </label>
        <label className="block">
          <span className="text-xs text-gray-400">{t("Valid from", "ប្រើបានចាប់ពី")}</span>
          <input type="date" className={`${inputCls} [color-scheme:dark]`} value={f.startAt} onChange={set("startAt")} name="start" />
        </label>
        <label className="block">
          <span className="text-xs text-gray-400">{t("Valid until (inclusive)", "ប្រើបានរហូតដល់ (រួមទាំងថ្ងៃនោះ)")}</span>
          <input type="date" className={`${inputCls} [color-scheme:dark]`} value={f.endAt} onChange={set("endAt")} name="end" min={f.startAt || undefined} />
        </label>
      </div>
      <p className="text-[11px] text-gray-500 -mt-2">
        {t("Leave dates empty for no limit. The discount applies to seats and snacks in one booking, checked by the server at payment.", "ទុកកាលបរិច្ឆេទទទេ បើគ្មានកំណត់។ ការបញ្ចុះតម្លៃអនុវត្តលើកៅអី និងអាហារសម្រន់ក្នុងការកក់មួយ ហើយម៉ាស៊ីនបម្រើត្រួតពិនិត្យនៅពេលទូទាត់។")}
      </p>
      <div className="flex items-center gap-2">
        <Switch on={f.isActive} onChange={(v) => setF((x) => ({ ...x, isActive: v }))} label={t("Active", "សកម្ម")} />
        <span className="text-sm">{f.isActive ? t("Active", "សកម្ម") : t("Off", "បិទ")}</span>
      </div>
      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="flex items-center gap-1.5 text-xs font-semibold bg-gray-800 text-gray-300 hover:text-white px-4 py-2 rounded-lg">
          <X className="w-3.5 h-3.5" /> {t("Cancel", "បោះបង់")}
        </button>
        <button type="submit" disabled={saving} className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg disabled:opacity-40">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          {t("Save coupon", "រក្សាទុកគូប៉ុង")}
        </button>
      </div>
    </form>
  );
}

function CouponsPanel({ t, coupons, today, reload }) {
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);

  const toggle = async (c) => {
    setBusy(c.id);
    setMsg(null);
    try {
      await CouponsAPI.update(c.id, { code: c.code, pct: c.pct, isActive: !c.isActive, startAt: c.startAt, endAt: c.endAt });
      await reload();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (c) => {
    if (!confirm(t(`Delete the coupon "${c.code}"? This can't be undone.`, `លុបគូប៉ុង "${c.code}"? មិនអាចត្រឡប់វិញបានទេ។`))) return;
    setBusy(c.id);
    setMsg(null);
    try {
      await CouponsAPI.remove(c.id);
      await reload();
      setMsg({ ok: true, text: t("Coupon deleted.", "បានលុបគូប៉ុង។") });
    } catch (e) {
      setMsg({ ok: false, text: e.message }); // e.g. "used by 3 bookings ... turn it off instead"
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {editing && (
        <CouponForm
          t={t}
          initial={editing.id ? editing : null}
          onCancel={() => setEditing(null)}
          onSaved={async (_c, how) => {
            setEditing(null);
            await reload();
            setMsg({ ok: true, text: how === "created" ? t("Coupon created.", "បានបង្កើតគូប៉ុង។") : t("Coupon updated.", "បានកែគូប៉ុង។") });
          }}
        />
      )}

      <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold">{t("Promo codes", "កូដប្រូម៉ូសិន")}</h3>
            <p className="text-xs text-gray-400 mt-1">
              {t(
                "Customers type a code on the Payment step. A coupon used by a booking or an offer can't be deleted: turn it off instead.",
                "អតិថិជនវាយកូដនៅជំហានទូទាត់។ គូប៉ុងដែលមានការកក់ ឬការផ្តល់ជូនប្រើ មិនអាចលុបបានទេ៖ សូមបិទវាជំនួស។"
              )}
            </p>
          </div>
          {!editing && (
            <button type="button" onClick={() => { setMsg(null); setEditing({}); }} className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg">
              <Plus className="w-3.5 h-3.5" /> {t("Add coupon", "បន្ថែមគូប៉ុង")}
            </button>
          )}
        </div>

        {msg && <p role="status" className={`text-xs mb-3 ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</p>}

        {!coupons ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-red-500" />
          </div>
        ) : coupons.length === 0 ? (
          <p className="text-center py-10 text-sm text-gray-500">{t("No coupons yet.", "មិនទាន់មានគូប៉ុងទេ។")}</p>
        ) : (
          <ul className="space-y-2">
            {coupons.map((c) => (
              <li key={c.id} data-coupon-id={c.id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 bg-gray-950/60 border border-gray-800 rounded-xl p-3">
                <span className="w-12 h-12 rounded-lg bg-red-600/15 text-red-400 flex items-center justify-center flex-none font-bold text-sm">{c.pct}%</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold font-mono">{c.code}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <StatusBadge t={t} status={statusOf(c, today)} />
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    {dayRange(t, c)} · {t("used in", "ប្រើក្នុង")} {c.bookingCount} {t("booking(s)", "ការកក់")} · {c.offerCount} {t("offer(s)", "ការផ្តល់ជូន")}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 w-full sm:w-auto sm:ml-auto border-t border-gray-800 pt-2 sm:border-0 sm:pt-0">
                  <Switch on={c.isActive} disabled={busy === c.id} onChange={() => toggle(c)} label={t(`Active: ${c.code}`, `សកម្ម៖ ${c.code}`)} />
                  <button type="button" onClick={() => { setMsg(null); setEditing(c); }} aria-label={t(`Edit ${c.code}`, `កែ ${c.code}`)} className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" disabled={busy === c.id} onClick={() => remove(c)} aria-label={t(`Delete ${c.code}`, `លុប ${c.code}`)} className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white hover:bg-red-600 disabled:opacity-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ======================= Tab ======================= */

export default function ManagerOffers({ t }) {
  const [sub, setSub] = useState("offers"); // offers | coupons
  const [coupons, setCoupons] = useState(null);
  const [today, setToday] = useState("");
  const [loadErr, setLoadErr] = useState(null);

  const loadCoupons = useCallback(
    () =>
      CouponsAPI.list()
        .then((r) => {
          setCoupons(r.coupons);
          setToday(r.today);
          setLoadErr(null);
        })
        .catch((e) => {
          setCoupons([]);
          setLoadErr(e.message);
        }),
    []
  );
  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const subBtn = (key, Icon, en, km) => (
    <button
      type="button"
      role="tab"
      aria-selected={sub === key}
      onClick={() => setSub(key)}
      className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition ${sub === key ? "bg-red-600 text-white" : "bg-gray-900 text-gray-300 hover:text-white border border-gray-800"}`}
    >
      <Icon className="w-4 h-4" /> {t(en, km)}
    </button>
  );

  return (
    <div className="space-y-6">
      <div role="tablist" className="flex gap-2">
        {subBtn("offers", Tag, "Offers", "ការផ្តល់ជូន")}
        {subBtn("coupons", BadgePercent, "Coupons", "គូប៉ុង")}
      </div>
      {loadErr && <p role="alert" className="text-xs text-red-400">{loadErr}</p>}
      {sub === "offers" ? (
        <OffersPanel t={t} coupons={coupons} today={today} />
      ) : (
        <CouponsPanel t={t} coupons={coupons} today={today} reload={loadCoupons} />
      )}
    </div>
  );
}
