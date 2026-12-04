// Snack cart shared between the Snacks page and the Booking page.
// ------------------------------------------------------------
// There is no stand-alone snack order in the backend: snacks are sent as
// `food` lines when a movie booking is created (POST /api/bookings).
// So the Snacks page only collects a selection here, and the Booking page
// pre-fills its existing "Add snacks & drinks" section from it. Nothing is
// ordered or paid until the customer completes a movie booking.
//
// Stored in sessionStorage (this browser tab only) as { itemId: qty }.
import { useCallback, useEffect, useState } from "react";

const KEY = "lotus_snack_cart";
export const MAX_QTY = 20;

function readRaw() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY));
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

function writeRaw(cart) {
  try {
    if (Object.keys(cart).length) sessionStorage.setItem(KEY, JSON.stringify(cart));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable (private mode etc.) — cart just won't persist */
  }
}

// Cart limited to items that exist on the current menu, with sane quantities.
export function readSnackCart(menu) {
  const ids = new Set(menu.map((m) => m.id));
  const out = {};
  for (const [id, qty] of Object.entries(readRaw())) {
    const n = Number(qty);
    if (ids.has(Number(id)) && Number.isInteger(n) && n > 0) out[id] = Math.min(n, MAX_QTY);
  }
  return out;
}

export function clearSnackCart() {
  writeRaw({});
}

export function useSnackCart() {
  const [cart, setCart] = useState(readRaw);

  useEffect(() => writeRaw(cart), [cart]);

  const add = useCallback(
    (id) => setCart((c) => ({ ...c, [id]: Math.min((c[id] || 0) + 1, MAX_QTY) })),
    []
  );
  const decrement = useCallback(
    (id) =>
      setCart((c) => {
        const out = { ...c };
        const n = (out[id] || 0) - 1;
        if (n <= 0) delete out[id];
        else out[id] = n;
        return out;
      }),
    []
  );
  const remove = useCallback(
    (id) =>
      setCart((c) => {
        const out = { ...c };
        delete out[id];
        return out;
      }),
    []
  );
  const clear = useCallback(() => setCart({}), []);
  // Drop ids that are no longer on the menu (e.g. item made unavailable).
  const prune = useCallback(
    (menu) =>
      setCart((c) => {
        const valid = new Set(menu.map((m) => String(m.id)));
        const out = Object.fromEntries(Object.entries(c).filter(([id]) => valid.has(id)));
        return Object.keys(out).length === Object.keys(c).length ? c : out;
      }),
    []
  );

  return { cart, add, decrement, remove, clear, prune };
}
