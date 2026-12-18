import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  CreditCard,
  Wallet,
  Lock,
  Loader2,
  Popcorn,
  Plus,
  Minus,
  ChevronDown,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import { QRCodeCanvas } from "qrcode.react";
import { ShowtimesAPI, BookingsAPI, CouponsAPI, ConcessionsAPI, AcledaAPI, BakongAPI, MoviesAPI } from "../../api/client";
import { readSnackCart, clearSnackCart } from "../Snacks/snackCart";
import BookingHero from "../Booking/BookingHero";
import BookingSteps from "../Booking/BookingSteps";
import ScreenShape from "../Booking/ScreenShape";
import SeatGrid from "../Booking/SeatGrid";
import SelectedSeats from "../Booking/SelectedSeats";
import { formatOf, dateParts, timeParts } from "../Booking/formatConfig";

const CATEGORIES = [
  { key: "POPCORN", en: "Popcorn", km: "ពោតលីង" },
  { key: "DRINK", en: "Drinks", km: "ភេសជ្ជៈ" },
  { key: "SNACK", en: "Snacks", km: "អាហារសម្រន់" },
  { key: "COMBO", en: "Combos", km: "ឈុត" },
];

const PAYMENTS = [
  { key: "VISA", label: "Visa", icon: CreditCard },
  { key: "MASTERCARD", label: "MasterCard", icon: CreditCard },
  { key: "KHQR", label: "KHQR", icon: Wallet },
  { key: "ABA", label: "ABA Pay", icon: Wallet },
  { key: "PAYPAL", label: "PayPal", icon: Wallet },
];

const SEAT_POLL_MS = 4000; // how often the seat map is refreshed while the seat step is open

// A new showtime (and so maybe another branch) starts empty: no seats, price or promo carried over.
export default function Booking() {
  const { showtimeId } = useParams();
  return <BookingScreen key={showtimeId} />;
}

function BookingScreen() {
  const { showtimeId } = useParams();
  const { t, isKhmer } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [selected, setSelected] = useState([]); // show_seat_id[]
  // Promo code: only a code the server said is valid counts as applied.
  const [couponInput, setCouponInput] = useState("");
  const [applied, setApplied] = useState(null); // { code, pct } | null
  const [couponMsg, setCouponMsg] = useState(null); // { ok, text } | null
  const [checking, setChecking] = useState(false);
  const [method, setMethod] = useState("KHQR");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // snacks & drinks
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState({}); // { itemId: qty }
  const [foodOpen, setFoodOpen] = useState(false);
  const [tab, setTab] = useState("POPCORN");

  // KHQR payment modal
  const [pay, setPay] = useState(null); // { bookingId, khqr, total, live?, expiresAt? }
  // Bakong live mode only: PENDING | PAID | EXPIRED, and whether the last check failed
  const [payStatus, setPayStatus] = useState("PENDING");
  const [checkFailed, setCheckFailed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [acledaLive, setAcledaLive] = useState(false);

  // layout only: 0 = choose seats (+ snacks), 1 = payment
  const [step, setStep] = useState(0);
  // poster + banner for the header (the seat API doesn't include them)
  const [movie, setMovie] = useState(null);
  const movieId = data?.showtime?.movie_id;
  useEffect(() => {
    if (!movieId) return;
    MoviesAPI.get(movieId)
      .then(setMovie)
      .catch(() => setMovie(null));
  }, [movieId]);

  useEffect(() => {
    ShowtimesAPI.seats(showtimeId)
      .then(setData)
      .catch((e) => setError(e.message));
    ConcessionsAPI.list()
      .then((items) => {
        setMenu(items);
        // Pre-fill snacks chosen on the Snacks page (/snacks), if any.
        const fromSnacksPage = readSnackCart(items);
        if (Object.keys(fromSnacksPage).length) {
          setCart(fromSnacksPage);
          setFoodOpen(true);
        }
      })
      .catch(() => {}); // menu is optional — booking still works without it
    AcledaAPI.status()
      .then((s) => setAcledaLive(!!s.enabled))
      .catch(() => setAcledaLive(false));
  }, [showtimeId]);

  // Live seat map: re-fetch every 4 s while the seat step is open. Not while a booking is being
  // submitted (busy) or paid (pay). One request at a time; a late reply after the step ended is dropped.
  const seatsLoaded = !!data;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    if (step !== 0 || busy || pay || !seatsLoaded) return undefined;
    let cancelled = false;
    let inFlight = false;
    const tick = async () => {
      if (inFlight || document.hidden) return;
      inFlight = true;
      try {
        const fresh = await ShowtimesAPI.seats(showtimeId);
        if (cancelled) return;
        setData(fresh);
        const open = new Set(fresh.seats.filter((s) => s.status === "AVAILABLE").map((s) => s.show_seat_id));
        if (selectedRef.current.some((id) => !open.has(id))) {
          // someone else took a seat the customer had picked: drop it and say so
          setSelected((cur) => cur.filter((id) => open.has(id)));
          setError(
            t(
              "A seat you picked was just taken and was removed from your selection.",
              "កៅអីដែលអ្នកបានជ្រើសរើសទើបតែត្រូវបានគេយកទៅ ហើយត្រូវបានដកចេញពីការជ្រើសរើសរបស់អ្នក។"
            )
          );
        }
      } catch {
        /* keep the current map; the next tick tries again */
      } finally {
        inFlight = false;
      }
    };
    const id = setInterval(tick, SEAT_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [showtimeId, step, busy, pay, seatsLoaded, t]);

  // 5-minute countdown while the KHQR is on screen
  useEffect(() => {
    if (!pay) return;
    // live mode: count down to the server's expiry; demo mode: 5 minutes
    setSecondsLeft(
      pay.expiresAt ? Math.max(0, Math.round((Date.parse(pay.expiresAt) - Date.now()) / 1000)) : 300
    );
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(id);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [pay]);

  // Bakong live mode: ask the server every 5 s whether the payment arrived.
  // Only the server (after Bakong confirms) can mark the booking paid.
  useEffect(() => {
    if (!pay?.live) return;
    setPayStatus("PENDING");
    setCheckFailed(false);
    let stopped = false;
    const tick = async () => {
      try {
        const r = await BakongAPI.check(pay.bookingId);
        if (stopped) return;
        setCheckFailed(false);
        if (r.status === "PAID") {
          stopped = true;
          setPayStatus("PAID");
          navigate(`/ticket/${pay.bookingId}`);
        } else if (r.status === "EXPIRED") {
          stopped = true;
          setPayStatus("EXPIRED");
        }
      } catch {
        if (!stopped) setCheckFailed(true); // keep waiting; try again next tick
      }
    };
    tick();
    const id = setInterval(() => !stopped && tick(), 5000);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [pay, navigate]);

  // ---------- server price (POST /api/bookings/quote) ----------
  // The exact input the booking will be sent with. Only an applied (server-
  // checked) code goes in; text typed but not applied is ignored.
  const quoteInput = useMemo(() => {
    if (!selected.length) return null;
    const food = Object.entries(cart)
      .filter(([id, q]) => q > 0 && menu.some((m) => m.id === Number(id)))
      .map(([id, q]) => ({ itemId: Number(id), quantity: q }));
    return {
      showtimeId: Number(showtimeId),
      showSeatIds: selected,
      food,
      ...(applied ? { couponCode: applied.code } : {}),
    };
  }, [selected, cart, menu, applied, showtimeId]);
  const quoteKey = quoteInput ? JSON.stringify(quoteInput) : "";

  const [quote, setQuote] = useState(null); // server reply + { key, input }
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  // Bumped when the customer enters the payment step so the price (and any
  // coupon that expired meanwhile) is re-checked even if nothing else changed.
  const [requoteTick, setRequoteTick] = useState(0);

  // Re-quote ~300 ms after seats, snacks, the applied code or entering step 2 change.
  // Replies for an older input are dropped.
  useEffect(() => {
    if (!quoteInput) {
      setQuote(null);
      setQuoteError("");
      setQuoteLoading(false);
      return;
    }
    let stale = false;
    setQuoteLoading(true);
    setQuoteError("");
    const id = setTimeout(async () => {
      try {
        const q = await BookingsAPI.quote(quoteInput);
        if (!stale) setQuote({ ...q, key: quoteKey, input: quoteInput });
      } catch (e) {
        if (stale) return;
        setQuote(null);
        setQuoteError(
          e.status
            ? e.message
            : t("Could not get the price. Check your connection and try again.", "មិនអាចយកតម្លៃបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយព្យាយាមម្តងទៀត។")
        );
      } finally {
        if (!stale) setQuoteLoading(false);
      }
    }, 300);
    return () => {
      stale = true;
      clearTimeout(id);
    };
    // quoteKey captures every field of quoteInput
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey, requoteTick]);

  if (error && !data)
    return <div className="min-h-screen bg-[#0D0D0D] text-white pt-32 text-center">{error}</div>;
  if (!data)
    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white pt-32 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  // Started (server's Phnom Penh time): no seat map. A payment already on screen carries on.
  if (data.showtime.started && !pay)
    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white pt-32 px-4 text-center">
        <p role="alert">
          {t("This show has already started. Please choose another time.", "ការបញ្ចាំងនេះបានចាប់ផ្ដើមហើយ។ សូមជ្រើសរើសម៉ោងផ្សេង។")}
        </p>
        <button type="button" onClick={() => navigate(`/Detail/${data.showtime.movie_id}#showtimes`)} className="mt-4 rounded-lg bg-red-600 px-4 py-2 font-semibold hover:bg-red-500">
          {t("See other showtimes", "មើលម៉ោងបញ្ចាំងផ្សេង")}
        </button>
      </div>
    );

  const selectedSeats = data.seats.filter((s) => selected.includes(s.show_seat_id));

  const foodLines = Object.entries(cart)
    .filter(([, q]) => q > 0)
    .map(([id, q]) => ({ item: menu.find((m) => m.id === Number(id)), qty: q }))
    .filter((l) => l.item);
  // Only for the "+$x" badge on the snack picker; every total below is the server's.
  const snackPickerSum = foodLines.reduce((a, l) => a + l.item.price * l.qty, 0);

  // All totals come from the server quote. While a new quote is on its way
  // the last one stays on screen and Pay is disabled.
  const money = (v) => `$${(Number(v) || 0).toFixed(2)}`;
  const q = quote && selected.length ? quote : null;
  const quoteFresh = !!quote && quote.key === quoteKey && !quoteLoading;
  // The applied code stopped being valid (e.g. expired since it was checked):
  // the server won't take it, so the customer must remove it first.
  const couponRejected = !!q?.coupon && !q.coupon.valid;
  // Only customers can book. This just explains it and disables the buttons;
  // the real rule is enforced by the server (POST /api/bookings -> 403).
  const cannotBook = !!user && user.role !== "CUSTOMER";
  // The server refuses it too (409 BRANCH_TEMP_CLOSED); this only explains it before the customer tries.
  const branchClosed = data.showtime?.branch?.status === "TEMPORARILY_CLOSED";
  const blocked = cannotBook || branchClosed;
  const canPay = !busy && !blocked && !!selected.length && quoteFresh && !quoteError && !couponRejected;

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponMsg({ ok: false, text: t("Enter a promo code.", "សូមបញ្ចូលកូដបញ្ចុះតម្លៃ។") });
      return;
    }
    setChecking(true);
    setCouponMsg(null);
    try {
      const r = await CouponsAPI.check(code);
      if (r.valid) {
        setApplied({ code: r.code, pct: r.pct });
        setCouponMsg({ ok: true, text: `−${r.pct}%` });
      } else {
        setApplied(null);
        setCouponMsg({ ok: false, text: r.reason });
      }
    } catch (e) {
      setCouponMsg({
        ok: false,
        text:
          e.status === 429
            ? t("Too many attempts, wait a minute", "ព្យាយាមច្រើនដងពេក សូមរង់ចាំមួយនាទី")
            : e.message,
      });
    } finally {
      setChecking(false);
    }
  };
  const removeCoupon = () => {
    setApplied(null);
    setCouponMsg(null);
    setCouponInput("");
  };

  const addItem = (id) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const removeItem = (id) =>
    setCart((c) => {
      const n = (c[id] || 0) - 1;
      const out = { ...c };
      if (n <= 0) delete out[id];
      else out[id] = n;
      return out;
    });
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const toggle = (seat) => {
    if (seat.status !== "AVAILABLE") return;
    setSelected((cur) =>
      cur.includes(seat.show_seat_id)
        ? cur.filter((id) => id !== seat.show_seat_id)
        : cur.length >= 10
        ? cur
        : [...cur, seat.show_seat_id]
    );
  };

  const checkout = async () => {
    setError("");
    if (!user) {
      navigate("/Login");
      return;
    }
    if (!selected.length) {
      setError(t("Please select at least one seat.", "សូមជ្រើសរើសកៅអីយ៉ាងតិចមួយ។"));
      return;
    }
    if (!canPay) return; // price not confirmed by the server yet
    setBusy(true);
    try {
      // Exactly what the quote on screen was priced with
      // (showtimeId, showSeatIds, food, couponCode).
      const res = await BookingsAPI.create({ ...quote.input, paymentMethod: method });
      clearSnackCart(); // snacks are now part of this booking
      // KHQR: if the server has live ACLEDA credentials, hand the customer
      // to ACLEDA's own KHQR page (a real, scannable payment). Otherwise fall
      // back to the locally generated demo QR.
      if (method === "ABA" || method === "KHQR") {
        // Bakong live mode: the server made this booking PENDING with a
        // real, one-time KHQR. Show it and wait for Bakong's confirmation.
        if (res.paymentStatus === "PENDING") {
          setPay({ bookingId: res.bookingId, khqr: res.khqrString, total: res.total, live: true, expiresAt: res.expiresAt });
          return;
        }
        if (acledaLive) {
          try {
            const p = await AcledaAPI.pay(res.bookingId);
            // remember where to come back to
            sessionStorage.setItem("lotus_pending_booking", String(res.bookingId));
            // build and submit a form -> ACLEDA renders the KHQR page
            const f = document.createElement("form");
            f.method = "POST";
            f.action = p.action;
            Object.entries(p.fields).forEach(([k, v]) => {
              const i = document.createElement("input");
              i.type = "hidden";
              i.name = k;
              i.value = v;
              f.appendChild(i);
            });
            document.body.appendChild(f);
            f.submit();
            return;
          } catch (e) {
            // live call failed -> show the demo QR instead of blocking the sale
            console.warn("ACLEDA live payment unavailable:", e.message);
          }
        }
        setPay({ bookingId: res.bookingId, khqr: res.khqrString, total: res.total });
      } else {
        navigate(`/ticket/${res.bookingId}`);
      }
    } catch (e) {
      setError(e.message);
      // reload seat map in case seats were taken
      ShowtimesAPI.seats(showtimeId).then(setData);
      setSelected([]);
    } finally {
      setBusy(false);
    }
  };

  const mmss = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const st = data.showtime;
  const fmt = formatOf(st.screen_type);
  const d = dateParts(st.show_date, isKhmer ? "km-KH" : "en-US");
  const tm = timeParts(st.start_time);
  const movieTitle = isKhmer && st.title_km ? st.title_km : st.title;
  const COLS = "lg:grid-cols-[250px_1fr_150px]";

  const goNext = () => {
    setError("");
    if (!selected.length) {
      setError(t("Please select at least one seat.", "សូមជ្រើសរើសកៅអីយ៉ាងតិចមួយ។"));
      return;
    }
    setRequoteTick((n) => n + 1);
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const goBack = () => {
    setError("");
    setStep(0);
  };
  const cancel = () => navigate(`/Detail/${st.movie_id}`);

  // date / time / type / branch — right column on desktop, rows on phones
  const showInfo = (
    <>
      <div className="col-span-3">
        <p className="text-xs text-gray-500 mb-1.5">{t("Branch:", "សាខា៖")}</p>
        {st.branch ? (
          <>
            <p className="text-sm font-bold">{t(st.branch.name, st.branch.nameKm)}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{t(st.branch.address, st.branch.addressKm)}</p>
          </>
        ) : (
          <p className="text-sm font-bold">{st.cinema}</p>
        )}
      </div>
      <div>
        <p className="text-xs text-gray-500 mb-1.5">{t("Date:", "កាលបរិច្ឆេទ៖")}</p>
        <div className="inline-flex flex-col items-center justify-center w-[70px] h-[70px] border border-white/15 bg-[#1A1A1A] rounded">
          <span className="text-3xl font-light leading-none">{d.day}</span>
          <span className="text-xs uppercase mt-1">{d.mon}</span>
        </div>
      </div>
      <div>
        <p className="text-xs text-gray-500 mb-1.5">{t("Time:", "ម៉ោង៖")}</p>
        <p className="text-xl font-light">
          {tm.time} <span className="text-xs">{tm.ampm}</span>
        </p>
      </div>
      <div>
        <p className="text-xs text-gray-500 mb-1.5">{t("Type:", "ប្រភេទ៖")}</p>
        <p className="text-sm font-bold tracking-wide">{fmt.label}</p>
        <p className="text-[11px] text-gray-500 mt-0.5">
          {st.hall_name} · {t("Floor", "ជាន់")} {st.floor}
        </p>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white pb-28 lg:pb-16">
      <BookingHero title={movieTitle} banner={movie?.banner} poster={movie?.poster} cols={COLS} />

      {cannotBook && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
          <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {t("Only customers can book tickets.", "មានតែអតិថិជនប៉ុណ្ណោះដែលអាចកក់សំបុត្របាន។")}
          </p>
        </div>
      )}

      {branchClosed && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
          <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {t(
              "This branch is temporarily closed. New bookings and new showtimes cannot be made here for now. Existing showtimes stay listed, and customers with a valid ticket can still attend under the usual conditions.",
              "សាខានេះបានបិទបណ្ដោះអាសន្ន។ បច្ចុប្បន្ន មិនអាចធ្វើការកក់ថ្មី ឬបង្កើតការបញ្ចាំងថ្មីនៅសាខានេះបានទេ។ ការបញ្ចាំងដែលមានស្រាប់នៅតែបង្ហាញក្នុងបញ្ជី ហើយអតិថិជនដែលមានសំបុត្រត្រឹមត្រូវនៅតែអាចចូលទស្សនាបានតាមលក្ខខណ្ឌធម្មតា។"
            )}
          </p>
        </div>
      )}

      <div className={`max-w-6xl mx-auto px-4 sm:px-6 grid ${COLS} gap-6 lg:gap-10`}>
        {/* ---------- left: poster, picked seats, total, buttons ---------- */}
        <aside className="order-2 lg:order-none">
          {movie?.poster && (
            <img
              src={movie.poster}
              alt={movieTitle}
              className="hidden lg:block relative z-10 -mt-[240px] w-full aspect-[2/3] object-cover rounded shadow-[0_20px_50px_rgba(0,0,0,0.7)] mb-8"
            />
          )}
          <h2 className="lg:hidden text-sm font-semibold text-gray-300 mb-3">
            {t("Your seats", "កៅអីរបស់អ្នក")}
          </h2>
          <SelectedSeats seats={selectedSeats} onRemove={step === 0 ? toggle : undefined} />

          <div className="flex items-baseline justify-end gap-3 mt-5">
            <span className="text-sm text-gray-500">{t("Total:", "សរុប៖")}</span>
            <span className={`text-2xl font-light ${quoteLoading ? "opacity-50" : ""}`}>{money(step === 0 ? q?.subtotal : q?.total)}</span>
          </div>

          {error && step === 0 && <p className="text-red-400 text-xs mt-3 text-right">{error}</p>}

          <div className="hidden lg:grid grid-cols-2 gap-3 mt-8">
            {step === 0 ? (
              <>
                <button
                  type="button"
                  onClick={cancel}
                  className="border border-red-600 text-red-500 hover:bg-red-600/10 py-2.5 rounded font-semibold text-sm uppercase tracking-wide transition"
                >
                  {t("Cancel", "បោះបង់")}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={!selected.length || blocked}
                  className="bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed py-2.5 rounded font-semibold text-sm uppercase tracking-wide transition"
                >
                  {t("Next", "បន្ទាប់")}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={goBack}
                className="col-span-2 border border-white/20 text-gray-300 hover:text-white hover:border-white/40 py-2.5 rounded font-semibold text-sm uppercase tracking-wide transition"
              >
                {t("Back to seats", "ត្រឡប់ទៅកៅអី")}
              </button>
            )}
          </div>
        </aside>

        {/* ---------- centre: steps + seat map / payment ---------- */}
        <main className="order-1 lg:order-none min-w-0 pt-6 lg:pt-8">
          <BookingSteps active={step} onStep={(i) => i === 0 && goBack()} />

          {/* date / time / type on phones */}
          <div className="lg:hidden grid grid-cols-3 gap-3 mt-5">{showInfo}</div>

          {step === 0 ? (
            <>
              {/* decorative: the seat grid slides up over it, so it must not catch taps on row A */}
              <div className="relative mt-8 pointer-events-none">
                {fmt.badge && (
                  <span className="absolute right-0 top-0 z-10 text-[10px] font-bold tracking-wider bg-red-600 text-white rounded px-2 py-1">
                    {fmt.badge}
                  </span>
                )}
                <ScreenShape variant={fmt.screen} id={`scr-${st.showtime_id}`} />
              </div>
              <div className="-mt-6 sm:-mt-10">
                <SeatGrid seats={data.seats} selected={selected} onToggle={toggle} size={fmt.seat} />
              </div>
            </>
          ) : (
            /* ---------- Step 2: payment ---------- */
            <div className="mt-8 bg-[#1A1A1A] border border-white/10 rounded-xl p-5 sm:p-6">
              <h2 className="text-lg font-bold mb-4">{t("Your Order", "ការកម្មង់របស់អ្នក")}</h2>

              <div className="flex flex-wrap gap-2 mb-4">
                {selectedSeats.map((s) => (
                  <span
                    key={s.show_seat_id}
                    className="bg-red-600/15 border border-red-600/40 text-red-300 text-xs px-2 py-1 rounded"
                  >
                    {s.seat_row}
                    {s.seat_col} · ${s.price}
                  </span>
                ))}
              </div>

              {/* food in cart */}
              {foodLines.length > 0 && (
                <div className="mb-4 space-y-1.5">
                  {foodLines.map((l) => (
                    <div key={l.item.id} className="flex justify-between items-center text-xs text-gray-300">
                      <span className="truncate pr-2">
                        {l.qty}× {isKhmer && l.item.nameKm ? l.item.nameKm : l.item.name}
                      </span>
                      <span className="font-mono text-gray-400 flex-none">
                        ${(l.item.price * l.qty).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Promo code: checked by the server (POST /api/coupons/check) */}
              <div className="mb-5">
                <h3 className="text-sm font-medium mb-2">{t("Promo code", "កូដបញ្ចុះតម្លៃ")}</h3>
                {applied ? (
                  <div className="flex items-center justify-between bg-red-600/10 border border-red-600/40 rounded-lg px-3 py-2 text-sm">
                    <span>
                      <span className="font-mono">{applied.code}</span>{" "}
                      <span className="text-red-400 font-semibold">−{applied.pct}%</span>
                    </span>
                    <button type="button" onClick={removeCoupon} className="text-xs text-gray-400 hover:text-white">
                      {t("Remove", "ដកចេញ")}
                    </button>
                  </div>
                ) : (
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyCoupon();
                    }}
                  >
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder={t("Enter a code", "បញ្ចូលកូដ")}
                      className="flex-1 min-w-0 bg-[#0D0D0D] border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-red-600"
                    />
                    <button
                      type="submit"
                      disabled={checking}
                      className="flex-none border border-red-600 text-red-400 hover:bg-red-600/10 disabled:opacity-50 rounded-lg px-4 text-sm font-semibold"
                    >
                      {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : t("Apply", "ប្រើ")}
                    </button>
                  </form>
                )}
                {couponMsg && !(applied && couponMsg.ok) && (
                  <p className="text-xs mt-2 text-red-400" role="status">
                    {couponMsg.text}
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-medium mb-2">{t("Payment", "ការទូទាត់")}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-5">
                  {PAYMENTS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setMethod(p.key)}
                      className={`flex items-center justify-center gap-1.5 p-2.5 rounded-lg text-xs transition border ${
                        method === p.key
                          ? "bg-red-600 border-red-600 text-white"
                          : "bg-white/5 border-white/10 hover:border-white/25 text-gray-300"
                      }`}
                    >
                      <p.icon className="w-4 h-4" />
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-1 text-sm">
                <Row label={t("Seats", "កៅអី")} val={selectedSeats.length} />
                <Row label={t("Seat total", "តម្លៃកៅអី")} val={money(q?.seatTotal)} />
                {q?.foodTotal > 0 && <Row label={t("Snacks", "អាហារ")} val={money(q.foodTotal)} />}
                <div className="flex justify-between pt-1 text-gray-300">
                  <span>{t("Subtotal", "សរុបរង")}</span>
                  <span>{money(q?.subtotal)}</span>
                </div>
                {q?.discount > 0 && (
                  <div className="flex justify-between text-red-400">
                    <span>
                      {t("Discount", "បញ្ចុះតម្លៃ")} ({q.discountPct}%)
                    </span>
                    <span>−{money(q.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 font-bold text-white text-base">
                  <span>{t("Total", "សរុប")}</span>
                  <span className={quoteLoading ? "opacity-50" : ""}>{money(q?.total)}</span>
                </div>
              </div>

              {quoteError && (
                <p className="text-red-400 text-xs mt-3" role="alert">
                  {quoteError}
                </p>
              )}
              {couponRejected && (
                <p className="text-red-400 text-xs mt-3" role="alert">
                  {q.coupon.reason} {t("Remove the code to continue.", "សូមដកកូដចេញ ដើម្បីបន្ត។")}
                </p>
              )}
              {error && <p className="text-red-400 text-xs mt-3">{error}</p>}

              <button
                type="button"
                onClick={checkout}
                disabled={!canPay}
                className="w-full mt-5 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed p-3 rounded-lg font-semibold transition"
              >
                {busy || quoteLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Lock className="w-5 h-5" />}
                {t("Pay", "ទូទាត់")} {quoteFresh ? money(quote.total) : ""}
              </button>

              {!user && (
                <p className="text-xs text-gray-500 mt-3 text-center">
                  {t("You'll be asked to log in.", "អ្នកនឹងត្រូវចូលគណនីជាមុនសិន។")}{" "}
                  <Link to="/Login" className="text-red-400">
                    {t("Login", "ចូលគណនី")}
                  </Link>
                </p>
              )}
            </div>
          )}

          {/* ---------- Snacks & drinks (step 1) ---------- */}
          {step === 0 && menu.length > 0 && (
            <div className="mt-10 border border-white/10 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setFoodOpen((o) => !o)}
                className="w-full flex items-center justify-between px-5 py-4 bg-[#1A1A1A] hover:bg-[#222] transition"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Popcorn className="w-5 h-5 text-red-500" />
                  {t("Add snacks & drinks", "បន្ថែមអាហារ និងភេសជ្ជៈ")}
                  {cartCount > 0 && (
                    <span className="bg-red-600 text-white text-xs rounded-full px-2 py-0.5">{cartCount}</span>
                  )}
                </span>
                <span className="flex items-center gap-3 text-sm text-gray-400">
                  {snackPickerSum > 0 && <span className="text-white font-mono">+${snackPickerSum.toFixed(2)}</span>}
                  <ChevronDown className={`w-5 h-5 transition-transform ${foodOpen ? "rotate-180" : ""}`} />
                </span>
              </button>

              {foodOpen && (
                <div className="p-5 bg-[#0D0D0D]/60">
                  {/* category tabs */}
                  <div className="flex gap-2 mb-5 flex-wrap">
                    {CATEGORIES.map((c) => {
                      const n = menu.filter((m) => m.category === c.key).length;
                      if (!n) return null;
                      return (
                        <button
                          key={c.key}
                          type="button"
                          onClick={() => setTab(c.key)}
                          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                            tab === c.key ? "bg-red-600 text-white" : "bg-white/5 text-gray-300 hover:bg-white/10"
                          }`}
                        >
                          {t(c.en, c.km)}
                        </button>
                      );
                    })}
                  </div>

                  {/* items */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    {menu
                      .filter((m) => m.category === tab)
                      .map((item) => {
                        const qty = cart[item.id] || 0;
                        return (
                          <div
                            key={item.id}
                            className={`flex gap-3 items-center rounded-xl p-3 border transition ${
                              qty ? "bg-red-600/10 border-red-600/40" : "bg-[#1A1A1A] border-white/10 hover:border-white/20"
                            }`}
                          >
                            {item.image && (
                              <img src={item.image} alt={item.name} className="w-14 h-14 rounded-lg object-cover flex-none" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold truncate">
                                {isKhmer && item.nameKm ? item.nameKm : item.name}
                              </p>
                              {item.description && (
                                <p className="text-[11px] text-gray-500 truncate">{item.description}</p>
                              )}
                              <p className="text-sm text-red-400 font-mono mt-0.5">${item.price.toFixed(2)}</p>
                            </div>

                            {qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => addItem(item.id)}
                                className="flex-none bg-white/10 hover:bg-red-600 w-8 h-8 rounded-lg flex items-center justify-center transition"
                                aria-label={t("Add", "បន្ថែម")}
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            ) : (
                              <div className="flex-none flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.id)}
                                  className="bg-white/10 hover:bg-white/20 w-7 h-7 rounded-md flex items-center justify-center"
                                  aria-label={t("Remove one", "ដកមួយ")}
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-5 text-center text-sm font-bold">{qty}</span>
                                <button
                                  type="button"
                                  onClick={() => addItem(item.id)}
                                  className="bg-red-600 hover:bg-red-500 w-7 h-7 rounded-md flex items-center justify-center"
                                  aria-label={t("Add one", "បន្ថែមមួយ")}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* ---------- right: date / time / type (desktop) ---------- */}
        <aside className="hidden lg:flex flex-col gap-8 pt-[88px]">{showInfo}</aside>
      </div>

      {/* ---------- phone: sticky action bar ---------- */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D0D0D]/95 backdrop-blur border-t border-white/10 px-4 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] text-gray-500">
            {selectedSeats.length} {t("seat(s)", "កៅអី")}
          </p>
          <p className={`text-lg font-semibold ${quoteLoading ? "opacity-50" : ""}`}>{money(step === 0 ? q?.subtotal : q?.total)}</p>
        </div>
        {step === 0 ? (
          <>
            <button
              type="button"
              onClick={cancel}
              className="border border-red-600 text-red-500 px-4 py-2.5 rounded font-semibold text-xs uppercase"
            >
              {t("Cancel", "បោះបង់")}
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={!selected.length || blocked}
              className="bg-red-600 disabled:opacity-40 px-6 py-2.5 rounded font-semibold text-xs uppercase"
            >
              {t("Next", "បន្ទាប់")}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={goBack}
            className="border border-white/20 text-gray-300 px-4 py-2.5 rounded font-semibold text-xs uppercase"
          >
            {t("Back", "ត្រឡប់")}
          </button>
        )}
      </div>

      {/* ---------- KHQR payment modal ---------- */}
      {pay && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-white text-gray-900 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl">
            {/* KHQR red header band */}
            <div className="bg-[#E21A2C] px-6 py-4 flex items-center justify-between">
              <span className="text-white font-extrabold tracking-wide text-lg">KHQR</span>
              <span className="text-white/90 text-xs flex items-center gap-1">
                <Clock className="w-4 h-4" /> {mmss(secondsLeft)}
              </span>
            </div>

            <div className="p-6 text-center">
              <p className="text-sm text-gray-500">{t("Lotus Cinema", "Lotus Cinema")}</p>
              <p className="text-3xl font-extrabold mt-1">
                ${pay.total.toFixed(2)} <span className="text-base font-medium text-gray-500">USD</span>
              </p>

              {pay.live ? (
                payStatus === "EXPIRED" || secondsLeft === 0 ? (
                  <div className="my-6">
                    <p className="text-red-600 font-semibold mb-2">
                      {t("QR expired. No payment was received.", "QR ផុតកំណត់។ មិនបានទទួលការទូទាត់ទេ។")}
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      {t(
                        "Your seats will be released. If you paid, please contact us with your booking reference.",
                        "កៅអីរបស់អ្នកនឹងត្រូវដោះលែង។ បើអ្នកបានបង់ សូមទាក់ទងយើងជាមួយលេខកក់។"
                      )}
                    </p>
                    <button
                      onClick={() => {
                        setPay(null);
                        ShowtimesAPI.seats(showtimeId).then(setData);
                        setSelected([]);
                      }}
                      className="w-full bg-gray-900 text-white py-3 rounded-xl font-semibold"
                    >
                      {t("Choose seats again", "ជ្រើសកៅអីម្តងទៀត")}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Real one-time KHQR with the amount inside (NBC format). */}
                    <div className="my-5 flex justify-center">
                      <div className="p-3 border-2 border-gray-200 rounded-2xl bg-white">
                        <QRCodeCanvas value={pay.khqr} size={220} includeMargin={false} aria-label="KHQR" />
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 font-semibold mb-1">
                      {t("Scan with your bank app", "ស្កេនដោយកម្មវិធីធនាគាររបស់អ្នក")}
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      {t("The amount is already in the QR.", "ចំនួនទឹកប្រាក់មានក្នុង QR រួចហើយ។")}
                    </p>
                    <p role="status" aria-live="polite" className="flex items-center justify-center gap-2 text-sm text-gray-700 mb-4">
                      <Loader2 className="w-4 h-4 animate-spin text-[#E21A2C]" />
                      {checkFailed
                        ? t("Can't reach the payment check right now — retrying…", "មិនអាចពិនិត្យការទូទាត់ពេលនេះ — កំពុងព្យាយាមម្តងទៀត…")
                        : t("Waiting for your payment…", "កំពុងរង់ចាំការទូទាត់របស់អ្នក…")}
                    </p>
                    <button onClick={() => setPay(null)} className="w-full text-gray-500 text-sm py-2">
                      {t("Close (seats stay held until the QR expires)", "បិទ (កៅអីនៅរក្សារហូតដល់ QR ផុតកំណត់)")}
                    </button>
                  </>
                )
              ) : secondsLeft > 0 ? (
                <>
                  {/* Real bank QR image. It carries the account identity but no
                      amount, so the amount is shown clearly above it for the
                      customer to enter — the way most shops in Cambodia do it. */}
                  <div className="my-5 flex justify-center">
                    <div className="p-3 border-2 border-gray-200 rounded-2xl bg-white">
                      <img
                        src="/videos/QR.jpg"
                        alt="KHQR"
                        className="w-[220px] h-[220px] object-contain"
                      />
                    </div>
                  </div>
                  <p className="text-sm text-gray-700 font-semibold mb-1">
                    {t("Scan with your bank app", "ស្កេនដោយកម្មវិធីធនាគាររបស់អ្នក")}
                  </p>
                  <p className="text-xs text-gray-500 mb-5">
                    {t(
                      `Enter the amount $${pay.total.toFixed(2)} when your bank app asks.`,
                      `សូមបញ្ចូលចំនួនទឹកប្រាក់ $${pay.total.toFixed(2)} ពេលកម្មវិធីធនាគារសួរ។`
                    )}
                  </p>

                  <button
                    onClick={() => navigate(`/ticket/${pay.bookingId}`)}
                    className="w-full bg-[#E21A2C] hover:bg-red-700 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    {t("Confirm payment — show my ticket", "បញ្ជាក់ការទូទាត់ — បង្ហាញសំបុត្រ")}
                  </button>
                  <button
                    onClick={() => setPay(null)}
                    className="w-full mt-2 text-gray-500 text-sm py-2"
                  >
                    {t("Cancel", "បោះបង់")}
                  </button>
                </>
              ) : (
                <div className="my-6">
                  <p className="text-red-600 font-semibold mb-4">
                    {t("QR expired. Your booking is still saved.", "QR ផុតកំណត់។ ការកក់នៅរក្សាទុក។")}
                  </p>
                  <button
                    onClick={() => navigate(`/ticket/${pay.bookingId}`)}
                    className="w-full bg-gray-900 text-white py-3 rounded-xl font-semibold"
                  >
                    {t("Show my ticket", "បង្ហាញសំបុត្រ")}
                  </button>
                </div>
              )}

              <p className="text-[10px] text-gray-400 mt-4">
                {t(
                  "Lotus Cinema · KHQR payment",
                  "Lotus Cinema · ការទូទាត់តាម KHQR"
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const Row = ({ label, val }) => (
  <div className="flex justify-between text-gray-300">
    <span>{label}</span>
    <span>{val}</span>
  </div>
);