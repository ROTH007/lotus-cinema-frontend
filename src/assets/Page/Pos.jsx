// The staff till (/pos): Sell, Orders, Receipts. POS_STAFF only; the page gate is cosmetic, the server checks the role and the
// cinema from the database on every call. The cashier's name and the cinema in the header come from GET /api/pos/menu.
// The server prices every sale itself and the cart is kept here while you switch tabs.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Ban, Banknote, ClipboardList, Loader2, Lock, LogOut, Minus, Plus, Printer, Receipt, Search, ShoppingCart, Trash2, UserCircle, UtensilsCrossed, X } from "lucide-react";
import { PosAPI } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "./NotificationBell";
import { useLanguage } from "../../context/LanguageContext";
import { ConfirmDialog } from "./SuperadminShell";
import PosOrders from "./PosOrders";
import PosReceipts from "./PosReceipts";
import PosVoids from "./PosVoids";
import { cashierActions } from "./posVoidShared";
import PosReceipt from "./PosReceipt";
import {
  cartAdd, cartCount, cartSetQty, cartTotal, categoriesOf, categoryLabel, centsToInput, changeFor, filterItems, money, newTxnId,
  outcomeUnknown, parseCash, printReceipt, quickCash, saleError, salePayload, shortBy,
} from "./posShared";

const TABS = [
  { key: "sell", icon: ShoppingCart, en: "Sell", km: "លក់" },
  { key: "orders", icon: ClipboardList, en: "Orders", km: "ប្រវត្តិលក់" },
  { key: "receipts", icon: Receipt, en: "Receipts", km: "បង្កាន់ដៃ" },
  { key: "voids", icon: Ban, en: "Voids", km: "លុប" },
];
const focusCls = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500";

function Header({ t, isKhmer, toggleLanguage, menu, user, onLogout, onGo }) {
  const branch = menu?.branch ? (isKhmer ? menu.branch.nameKm || menu.branch.name : menu.branch.name) : "";
  return (
    <header className="sticky top-0 z-30 bg-black border-b border-white/10">
      <div className="flex items-center gap-3 sm:gap-5 px-3 sm:px-5 h-16">
        <img src="/videos/logo.png" alt="" className="w-9 h-9 object-contain flex-none" />
        <p className="font-extrabold text-xl tracking-tight flex-none">Lotus<span className="text-red-600">Cinema</span></p>
        <span className="hidden md:block h-6 w-px bg-white/20" aria-hidden="true" />
        <h1 className="hidden md:block font-semibold text-lg flex-none">{t("Staff POS", "ម៉ាស៊ីនលក់បុគ្គលិក")}</h1>
        <span className="hidden md:block h-6 w-px bg-white/20" aria-hidden="true" />
        <p className="hidden sm:flex items-center gap-2 text-[15px] min-w-0" data-testid="pos-branch">
          <Lock className="w-4 h-4 flex-none text-gray-300" aria-hidden="true" />
          <span className="truncate">{branch || (menu ? t("No cinema", "គ្មានរោងភាពយន្ត") : "…")}</span>
        </p>
        <div className="flex-1" />
        <NotificationBell user={user} t={t} onGo={onGo} />
        <button type="button" onClick={toggleLanguage} aria-label={t("Switch language to Khmer", "ប្តូរភាសាទៅអង់គ្លេស")}
          className={`flex rounded-lg overflow-hidden border border-white/20 text-sm font-bold flex-none ${focusCls}`}>
          <span className={`px-3 py-2 ${!isKhmer ? "bg-red-600" : "bg-black text-gray-300"}`}>EN</span>
          <span className={`px-3 py-2 ${isKhmer ? "bg-red-600" : "bg-black text-gray-300"}`}>KM</span>
        </button>
        <p className="hidden sm:flex items-center gap-2 text-[15px] min-w-0" data-testid="pos-cashier">
          <UserCircle className="w-6 h-6 flex-none" aria-hidden="true" />
          <span className="truncate max-w-[160px]">{menu?.cashier?.name || user?.username || "…"}</span>
        </p>
        <button type="button" onClick={onLogout} className={`flex items-center gap-2 min-h-11 px-3 rounded-xl text-sm hover:bg-white/10 flex-none ${focusCls}`}>
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t("Logout", "ចាកចេញ")}</span>
          <span className="sr-only sm:hidden">{t("Logout", "ចាកចេញ")}</span>
        </button>
      </div>
    </header>
  );
}

function Tabs({ tab, onPick, t, badges = {} }) {
  return (
    <nav aria-label={t("Till sections", "ផ្នែកម៉ាស៊ីនលក់")} className="flex md:flex-col gap-2 p-2 md:p-3 md:w-[104px] md:flex-none bg-black md:border-r border-b md:border-b-0 border-white/10 overflow-x-auto">
      {TABS.map((x) => {
        const Icon = x.icon;
        const on = tab === x.key;
        return (
          <button key={x.key} type="button" onClick={() => onPick(x.key)} aria-current={on ? "page" : undefined}
            className={`flex md:flex-col items-center justify-center gap-2 md:gap-1 min-h-12 md:min-h-[84px] flex-1 md:flex-none px-3 rounded-xl text-sm font-semibold ${focusCls} ${on ? "bg-red-600 text-white" : "text-gray-200 hover:bg-white/10"}`}>
            <span className="relative"><Icon className="w-6 h-6" aria-hidden="true" />
              {badges[x.key] > 0 && <span data-testid={`badge-${x.key}`} className="absolute -top-2 -right-3 min-w-5 h-5 px-1 rounded-full bg-emerald-500 text-black text-[11px] font-extrabold flex items-center justify-center">{badges[x.key]}<span className="sr-only"> {t("need action", "ត្រូវធ្វើសកម្មភាព")}</span></span>}
            </span> {t(x.en, x.km)}
          </button>
        );
      })}
    </nav>
  );
}

function Catalogue({ t, isKhmer, menu, category, setCategory, query, setQuery, onAdd, locked }) {
  const cats = categoriesOf(menu.items);
  const shown = filterItems(menu.items, category, query);
  return (
    <section aria-labelledby="catalogue-title" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="catalogue-title" className="text-2xl sm:text-3xl font-bold">{t("Food & Beverages", "អាហារ និងភេសជ្ជៈ")}</h2>
        <label className="relative w-full sm:w-72">
          <span className="sr-only">{t("Search products", "ស្វែងរកផលិតផល")}</span>
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search products…", "ស្វែងរកផលិតផល…")}
            className={`w-full min-h-11 rounded-xl bg-[#0F1422] border border-white/20 pl-10 pr-3 text-[15px] ${focusCls}`} />
        </label>
      </div>

      <div role="group" aria-label={t("Categories", "ប្រភេទ")} className="flex gap-2 mt-4 overflow-x-auto pb-1">
        {["ALL", ...cats].map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c}
            className={`min-h-11 px-5 rounded-lg text-[15px] font-semibold whitespace-nowrap ${focusCls} ${category === c ? "bg-red-600 text-white" : "bg-[#141B2D] text-gray-200 hover:bg-[#1b2440]"}`}>
            {c === "ALL" ? t("All items", "ទាំងអស់") : categoryLabel(c, t)}
          </button>
        ))}
      </div>

      {menu.items.length === 0 ? (
        <p className="py-16 text-center text-gray-400">{t("The menu is empty. Ask a manager to add items.", "មិនមានមុខម្ហូបទេ។ សូមស្នើអ្នកគ្រប់គ្រងបន្ថែម។")}</p>
      ) : shown.length === 0 ? (
        <p className="py-16 text-center text-gray-400">{t("No product matches.", "គ្មានផលិតផលត្រូវនឹងការស្វែងរកទេ។")}</p>
      ) : (
        <ul className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 mt-4">
          {shown.map((i) => {
            const name = isKhmer && i.nameKm ? i.nameKm : i.name;
            return (
              <li key={i.id}>
                <button type="button" disabled={locked} onClick={() => onAdd(i)} data-item-id={i.id}
                  aria-label={t(`Add ${name}, ${money(i.priceCents)}`, `បន្ថែម ${name} ${money(i.priceCents)}`)}
                  className={`group w-full text-left rounded-xl overflow-hidden bg-[#0F1422] border border-white/10 hover:border-red-500/60 disabled:opacity-50 disabled:cursor-not-allowed ${focusCls}`}>
                  <div className="aspect-[4/3] bg-[#0B0E17] flex items-center justify-center">
                    {i.image ? (
                      <img src={i.image} alt="" loading="lazy" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    ) : (
                      <UtensilsCrossed className="w-10 h-10 text-gray-600" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[17px] leading-tight break-words">{name}</p>
                      <p className="font-bold text-lg mt-1">{money(i.priceCents)}</p>
                    </div>
                    <span className="w-11 h-11 rounded-lg bg-red-600 group-hover:bg-red-500 flex items-center justify-center flex-none" aria-hidden="true"><Plus className="w-6 h-6" /></span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function OrderPanel({ t, isKhmer, cart, setQty, locked, canSell, cashText, setCashText, busy, error, pending, onPay, onClear, onClose }) {
  const total = cartTotal(cart);
  const tendered = parseCash(cashText);
  const change = changeFor(total, tendered);
  const short = shortBy(total, tendered);
  const quick = quickCash(total);
  const canPay = canSell && cart.length > 0 && change !== null && !busy;
  const pill = "min-h-11 rounded-lg bg-[#141B2D] border border-white/15 text-[17px] font-semibold hover:bg-[#1b2440] disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{t("Current order", "ការបញ្ជាទិញបច្ចុប្បន្ន")}</h2>
          <p className="text-gray-300">{t("Walk-in sale", "លក់ផ្ទាល់")}</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label={t("Close order", "បិទការបញ្ជាទិញ")} className={`lg:hidden min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-white/10 ${focusCls}`}>
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <p className="py-10 text-center text-gray-400 border-t border-white/10">{t("Tap a product to add it.", "ចុចលើផលិតផលដើម្បីបន្ថែម។")}</p>
      ) : (
        <ul className="border-t border-white/10 divide-y divide-white/10" aria-label={t("Items in this order", "ទំនិញក្នុងការបញ្ជាទិញនេះ")}>
          {cart.map((l) => {
            const name = isKhmer && l.nameKm ? l.nameKm : l.name;
            return (
              <li key={l.id} data-cart-id={l.id} className="py-3 flex items-center gap-3">
                {l.image ? <img src={l.image} alt="" className="w-12 h-12 rounded-md object-cover flex-none" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <span className="w-12 h-12 rounded-md bg-[#0B0E17] flex-none" />}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold break-words leading-tight">{name}</p>
                  <p className="text-sm text-gray-400">{money(l.priceCents)}</p>
                </div>
                <div className="flex items-center rounded-lg border border-white/20 flex-none">
                  <button type="button" disabled={locked} onClick={() => setQty(l.id, l.qty - 1)} aria-label={t(`Decrease quantity of ${name}`, `បន្ថយចំនួន ${name}`)} className={`min-h-11 min-w-11 flex items-center justify-center hover:bg-white/10 disabled:opacity-40 ${focusCls}`}><Minus className="w-4 h-4" aria-hidden="true" /></button>
                  <span className="w-9 text-center font-semibold" aria-live="polite" aria-label={t(`Quantity ${l.qty}`, `ចំនួន ${l.qty}`)}>{l.qty}</span>
                  <button type="button" disabled={locked} onClick={() => setQty(l.id, l.qty + 1)} aria-label={t(`Increase quantity of ${name}`, `បង្កើនចំនួន ${name}`)} className={`min-h-11 min-w-11 flex items-center justify-center hover:bg-white/10 disabled:opacity-40 ${focusCls}`}><Plus className="w-4 h-4" aria-hidden="true" /></button>
                </div>
                <p className="w-16 text-right font-bold flex-none">{money(l.priceCents * l.qty)}</p>
              </li>
            );
          })}
        </ul>
      )}

      <div className="border-t border-white/10 pt-3 space-y-1" aria-live="polite">
        <p className="flex justify-between text-gray-300"><span>{t("Subtotal", "សរុបរង")}</span><span>{money(total)}</span></p>
        <p className="flex justify-between text-2xl font-extrabold"><span>{t("Total", "សរុប")}</span><span data-testid="pos-total">{money(total)}</span></p>
      </div>

      <section aria-labelledby="cash-title" className="rounded-xl border border-white/15 bg-[#0F1422] p-4 space-y-3">
        <h3 id="cash-title" className="flex items-center gap-2 text-lg font-bold"><Banknote className="w-6 h-6" aria-hidden="true" /> {t("Cash payment", "ការបង់ប្រាក់សាច់ប្រាក់")}</h3>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="cash-received" className="text-gray-200">{t("Cash received", "ប្រាក់ទទួល")}</label>
          <input id="cash-received" inputMode="decimal" autoComplete="off" value={cashText} disabled={locked} onChange={(e) => setCashText(e.target.value)} placeholder="0.00"
            aria-invalid={cashText !== "" && tendered === null} className={`w-36 min-h-11 rounded-lg bg-black border border-white/30 px-3 text-right text-xl font-bold disabled:opacity-50 ${focusCls}`} />
        </div>
        <p className="flex justify-between text-lg" aria-live="polite">
          <span className="text-gray-200">{t("Change", "ប្រាក់អាប់")}</span>
          {short > 0 ? <span className="text-red-400 font-bold" data-testid="pos-short">{t(`Short by ${money(short)}`, `ខ្វះ ${money(short)}`)}</span> : <span className="font-bold" data-testid="pos-change">{change === null ? "—" : money(change)}</span>}
        </p>
        {cashText !== "" && tendered === null && <p role="alert" className="text-sm text-red-400">{t("Enter an amount like 10 or 10.50.", "បញ្ចូលចំនួនដូចជា 10 ឬ 10.50។")}</p>}
        <div className="grid grid-cols-4 gap-2" role="group" aria-label={t("Quick cash", "ប្រាក់រហ័ស")}>
          {quick.notes.map((n) => (
            <button key={n.cents} type="button" disabled={locked || !n.usable} onClick={() => setCashText(centsToInput(n.cents))} className={`${pill} ${focusCls}`}>{money(n.cents).replace(".00", "")}</button>
          ))}
          <button type="button" disabled={locked || quick.exact === null} onClick={() => setCashText(centsToInput(quick.exact))} className={`${pill} text-[15px] ${focusCls}`}>{t("Exact", "ត្រូវតាម")}</button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      <button type="button" disabled={!canPay} onClick={onPay} data-testid="pos-pay"
        className={`w-full min-h-14 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xl font-bold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed ${focusCls}`}>
        {busy && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
        {pending ? t("Retry the same sale", "ព្យាយាមលក់ដដែលម្ដងទៀត") : t("Complete cash payment", "បញ្ចប់ការបង់ប្រាក់")}
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={onClear} disabled={busy || (cart.length === 0 && cashText === "")} className={`min-h-12 rounded-xl border border-white/40 font-semibold hover:bg-white/10 disabled:opacity-40 flex items-center justify-center gap-2 ${focusCls}`}>
          <Trash2 className="w-4 h-4" aria-hidden="true" /> {t("Clear order", "សម្អាតការបញ្ជាទិញ")}
        </button>
        <button type="button" disabled aria-disabled="true" className="min-h-12 rounded-xl bg-[#141B2D] text-gray-400 font-semibold cursor-not-allowed">
          KHQR <span className="font-normal">({t("Coming soon", "ឆាប់ៗនេះ")})</span>
        </button>
      </div>
      <p className="text-center text-sm text-gray-400 flex items-center justify-center gap-2"><Receipt className="w-4 h-4" aria-hidden="true" /> {t("Receipt prints after sale", "បង្កាន់ដៃបោះពុម្ពក្រោយការលក់")}</p>
    </div>
  );
}

// The receipt shown right after a sale: Print, or start the next order.
function SoldDialog({ sale, duplicate, t, isKhmer, onClose }) {
  const printRef = useRef(null);
  useEffect(() => {
    printRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div role="dialog" aria-modal="true" aria-labelledby="sold-title" className="w-full max-w-md max-h-[94vh] overflow-y-auto rounded-2xl bg-[#0F1422] border border-white/10 p-5">
        <h2 id="sold-title" className="text-xl font-bold text-center">{t("Sale complete", "ការលក់បានបញ្ចប់")}</h2>
        {duplicate && <p className="text-sm text-amber-300 text-center mt-1">{t("This sale was already recorded. Showing its receipt.", "ការលក់នេះបានកត់ត្រារួចហើយ។ កំពុងបង្ហាញបង្កាន់ដៃ។")}</p>}
        <p className="text-center text-3xl font-extrabold mt-3" data-testid="sold-change">{t("Change", "ប្រាក់អាប់")}: {money(sale.changeCents)}</p>
        <div className="my-4"><PosReceipt sale={sale} t={t} isKhmer={isKhmer} /></div>
        <div className="grid grid-cols-2 gap-3">
          <button ref={printRef} type="button" onClick={printReceipt} className={`min-h-12 rounded-xl bg-red-600 hover:bg-red-700 font-bold flex items-center justify-center gap-2 ${focusCls}`}><Printer className="w-5 h-5" aria-hidden="true" /> {t("Print receipt", "បោះពុម្ពបង្កាន់ដៃ")}</button>
          <button type="button" onClick={onClose} data-testid="new-order" className={`min-h-12 rounded-xl border border-white/30 font-semibold hover:bg-white/10 ${focusCls}`}>{t("New order", "ការបញ្ជាទិញថ្មី")}</button>
        </div>
      </div>
    </div>
  );
}

export default function Pos() {
  const { user, logout } = useAuth();
  const { t, isKhmer, toggleLanguage } = useLanguage();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((x) => x.key === params.get("tab")) ? params.get("tab") : "sell";
  const receiptId = Number(params.get("receipt")) || null;
  const go = (key, extra = {}) => setParams({ tab: key, ...extra });

  const [menu, setMenu] = useState(null);
  const [menuError, setMenuError] = useState("");
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState([]);
  const [cashText, setCashText] = useState("");
  const [txnId, setTxnId] = useState(newTxnId); // one per cart: a retry of the same sale carries the same id, so it cannot be charged twice
  const [pending, setPending] = useState(false); // a sale whose outcome is unknown: the cart is locked until it is retried
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sold, setSold] = useState(null); // { sale, duplicate }
  const [panelOpen, setPanelOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const isPos = user?.role === "POS_STAFF";
  const [toRefund, setToRefund] = useState(0); // approved refunds this cashier still has to hand back: shown on the Voids tab
  const refreshBadge = useCallback(async () => {
    try {
      const { requests } = await PosAPI.voidRequests({ status: "APPROVED", limit: 100 });
      setToRefund(requests.filter((r) => cashierActions(r, user?.id).confirm).length);
    } catch {
      /* the badge is a hint; the Voids tab shows the real state and any error */
    }
  }, [user?.id]);
  useEffect(() => {
    if (!isPos) return undefined;
    refreshBadge();
    const id = setInterval(() => document.visibilityState === "visible" && refreshBadge(), 30000);
    return () => clearInterval(id);
  }, [isPos, refreshBadge]);

  const loadMenu = useCallback(async () => {
    setMenuError("");
    try {
      setMenu(await PosAPI.menu());
    } catch (e) {
      setMenuError(e.message);
    }
  }, []);
  useEffect(() => {
    if (isPos) loadMenu();
  }, [isPos, loadMenu]);

  const total = cartTotal(cart);
  const tendered = parseCash(cashText);

  const reset = () => {
    setCart([]);
    setCashText("");
    setTxnId(newTxnId());
    setPending(false);
    setError("");
    setPanelOpen(false);
  };

  const pay = async () => {
    if (busy || tendered === null) return;
    setBusy(true);
    setError("");
    try {
      const r = await PosAPI.sell(salePayload(cart, txnId, tendered));
      setSold({ sale: r.sale, duplicate: !!r.duplicate });
      reset();
    } catch (e) {
      if (outcomeUnknown(e)) {
        setPending(true);
        setError(t("We could not confirm this sale. Press Retry: the same sale will not be charged twice.", "មិនអាចបញ្ជាក់ការលក់នេះបានទេ។ សូមចុចព្យាយាមម្ដងទៀត៖ ការលក់ដដែលនឹងមិនត្រូវគិតលុយពីរដងទេ។"));
      } else {
        setError(saleError(e, t));
        if (e.code === "TXN_ID_REUSED") setTxnId(newTxnId());
        if (e.code === "BRANCH_TEMP_CLOSED" || e.code === "BRANCH_INACTIVE") loadMenu();
      }
    } finally {
      setBusy(false);
    }
  };

  const clear = () => (pending ? setConfirmClear(true) : reset());

  if (!user || !isPos)
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center gap-4 text-center p-6">
        <p>{t("The till is for POS staff accounts only.", "ម៉ាស៊ីនលក់សម្រាប់តែគណនីបុគ្គលិកម៉ាស៊ីនលក់ប៉ុណ្ណោះ។")}</p>
        <Link to="/Login" className="min-h-11 px-5 inline-flex items-center rounded-xl bg-red-600 font-semibold">{t("Log in", "ចូល")}</Link>
      </div>
    );

  const closedMsg = menu && !menu.canSell ? saleError({ code: menu.closedCode }, t) : "";
  const panel = (
    <OrderPanel t={t} isKhmer={isKhmer} cart={cart} locked={pending || busy} canSell={!!menu?.canSell}
      setQty={(id, q) => setCart((c) => cartSetQty(c, id, q))} cashText={cashText} setCashText={setCashText}
      busy={busy} error={error} pending={pending} onPay={pay} onClear={clear} onClose={() => setPanelOpen(false)} />
  );

  return (
    <div className="min-h-screen bg-black text-white text-[15px]" lang={isKhmer ? "km" : "en"}>
      <Header t={t} isKhmer={isKhmer} toggleLanguage={toggleLanguage} menu={menu} user={user} onLogout={logout} onGo={(key) => go(key)} />
      <div className="flex flex-col md:flex-row min-h-[calc(100vh-4rem)]">
        <Tabs tab={tab} onPick={(k) => go(k)} t={t} badges={{ voids: toRefund }} />

        {tab === "sell" ? (
          <div className="flex-1 min-w-0 flex">
            <main className="flex-1 min-w-0 p-4 sm:p-6 pb-28 lg:pb-6">
              {closedMsg && <p role="alert" className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-amber-200">{closedMsg}</p>}
              {menuError ? (
                <div role="alert" className="py-20 text-center"><p className="text-red-400">{menuError}</p><button type="button" onClick={loadMenu} className={`mt-3 min-h-11 px-4 rounded-xl border border-white/30 font-semibold hover:bg-white/10 ${focusCls}`}>{t("Try again", "ព្យាយាមម្ដងទៀត")}</button></div>
              ) : !menu ? (
                <div className="flex justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-red-500" aria-label={t("Loading", "កំពុងផ្ទុក")} /></div>
              ) : (
                <Catalogue t={t} isKhmer={isKhmer} menu={menu} category={category} setCategory={setCategory} query={query} setQuery={setQuery}
                  onAdd={(i) => setCart((c) => cartAdd(c, i))} locked={pending || busy || !menu.canSell} />
              )}
            </main>
            <aside aria-label={t("Current order", "ការបញ្ជាទិញបច្ចុប្បន្ន")} data-testid="order-panel"
              className={`${panelOpen ? "fixed inset-0 z-40 overflow-y-auto" : "hidden"} lg:block lg:static lg:w-[400px] lg:flex-none bg-[#07090F] lg:border-l border-white/10 lg:overflow-y-auto lg:max-h-[calc(100vh-4rem)] lg:sticky lg:top-16`}>
              {panel}
            </aside>
            {!panelOpen && (
              <button type="button" onClick={() => setPanelOpen(true)} data-testid="open-order"
                className={`lg:hidden fixed bottom-3 left-3 right-3 z-30 min-h-14 rounded-xl bg-red-600 font-bold shadow-xl flex items-center justify-between px-5 ${focusCls}`}>
                <span className="flex items-center gap-2"><ShoppingCart className="w-5 h-5" aria-hidden="true" /> {t(`View order (${cartCount(cart)})`, `មើលការបញ្ជាទិញ (${cartCount(cart)})`)}</span>
                <span>{money(total)}</span>
              </button>
            )}
          </div>
        ) : (
          <main className="flex-1 min-w-0 p-4 sm:p-6">
            {tab === "orders" ? (
              <PosOrders t={t} onOpenReceipt={(id) => go("receipts", { receipt: id })} onVoids={() => go("voids")} onChanged={refreshBadge} />
            ) : tab === "voids" ? (
              <PosVoids t={t} isKhmer={isKhmer} onChanged={refreshBadge} />
            ) : (
              <PosReceipts t={t} isKhmer={isKhmer} selectedId={receiptId} onSelect={(id) => go("receipts", { receipt: id })} onVoids={() => go("voids")} onChanged={refreshBadge} />
            )}
          </main>
        )}
      </div>

      {sold && <SoldDialog sale={sold.sale} duplicate={sold.duplicate} t={t} isKhmer={isKhmer} onClose={() => setSold(null)} />}
      <ConfirmDialog
        open={confirmClear}
        title={t("Discard this sale?", "បោះបង់ការលក់នេះ?")}
        body={t("It may already have been recorded. Check Orders before you start again.", "វាប្រហែលជាបានកត់ត្រារួចហើយ។ សូមពិនិត្យប្រវត្តិលក់មុនចាប់ផ្ដើមម្ដងទៀត។")}
        confirmLabel={t("Discard", "បោះបង់")}
        cancelLabel={t("Keep it", "រក្សាទុក")}
        danger
        busy={false}
        onConfirm={() => { setConfirmClear(false); reset(); }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
