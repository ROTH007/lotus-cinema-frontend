// Khmer names are built here (not toLocaleDateString("km-KH")) because the browser's Khmer
// locale data is not available everywhere and silently falls back to English.
const KM_DAYS = ["អាទិត្យ", "ច័ន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"];
const KM_MONTHS = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
const kmDigits = (n) => String(n).replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[d]);

export function formatDate(iso, isKhmer) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  if (isKhmer) return `ថ្ងៃ${KM_DAYS[d.getDay()]} ទី${kmDigits(d.getDate())} ខែ${KM_MONTHS[d.getMonth()]} ឆ្នាំ${kmDigits(d.getFullYear())}`;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}
