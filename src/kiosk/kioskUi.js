// Shared class names for the kiosk. Colours: red, black, white, gray only.
export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";

const BTN = `inline-flex items-center justify-center gap-3 rounded-2xl min-h-14 px-7 py-3 text-lg font-bold transition select-none disabled:opacity-40 disabled:cursor-not-allowed ${FOCUS}`;
export const BTN_PRIMARY = `${BTN} bg-red-600 text-white hover:bg-red-500 active:bg-red-700`;
export const BTN_SECONDARY = `${BTN} border-2 border-white/30 bg-white/5 text-white hover:bg-white/10 active:bg-white/15`;

export const CARD = "rounded-3xl border border-white/10 bg-[#1A1A1A]";
