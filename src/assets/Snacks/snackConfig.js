// Snacks page configuration — category tabs and small data helpers.
// Product data itself comes from the backend (GET /api/concessions);
// nothing here invents products or prices.

// `matches` lists the backend `category` values shown under each tab.
// The current menu uses POPCORN, DRINK, SNACK and COMBO. MEAL and DESSERT
// are included so items a manager adds under those names appear
// automatically.
export const SNACK_CATEGORIES = [
  { key: "all", en: "All Snacks", km: "ទាំងអស់", matches: null },
  { key: "popcorn", en: "Popcorn", km: "ពោតលីង", matches: ["POPCORN"] },
  { key: "drinks", en: "Drinks", km: "ភេសជ្ជៈ", matches: ["DRINK"] },
  { key: "combos", en: "Combos", km: "ឈុត", matches: ["COMBO"] },
  { key: "meals", en: "Meals", km: "អាហារ", matches: ["MEAL", "SNACK"] },
  { key: "desserts", en: "Desserts", km: "បង្អែម", matches: ["DESSERT"] },
];

export const isCombo = (item) => item.category === "COMBO";

export function inCategory(item, tab) {
  const cat = SNACK_CATEGORIES.find((c) => c.key === tab);
  return !cat || !cat.matches || cat.matches.includes(item.category);
}

// Size labels for the badge on product cards.
export const SIZE_LABELS = {
  SMALL: { en: "Small", km: "តូច" },
  MEDIUM: { en: "Medium", km: "មធ្យម" },
  LARGE: { en: "Large", km: "ធំ" },
};

// "1 large popcorn + 2 regular drinks" -> ["1 large popcorn", "2 regular drinks"]
export const comboContents = (description = "") =>
  description
    .split("+")
    .map((s) => s.trim())
    .filter(Boolean);

export const money = (n) => `$${Number(n).toFixed(2)}`;
