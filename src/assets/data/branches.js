// Placeholder branches — SAMPLE DATA ONLY, not real locations.
// Replace with real branch data (or an API call) later.
export const BRANCHES = [
  {
    id: "a",
    name: "Lotus Cinema – Branch A",
    nameKm: "Lotus Cinema – សាខា A",
    address: "Sample Street 1, Daun Penh, Phnom Penh (sample)",
    addressKm: "ផ្លូវគំរូ ១ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ (គំរូ)",
    hours: "Sample: 09:00 – 23:00 (sample data)",
    hoursKm: "គំរូ៖ ០៩:០០ – ២៣:០០ (ទិន្នន័យគំរូ)",
  },
  {
    id: "b",
    name: "Lotus Cinema – Branch B",
    nameKm: "Lotus Cinema – សាខា B",
    address: "Sample Street 2, Toul Kork, Phnom Penh (sample)",
    addressKm: "ផ្លូវគំរូ ២ ខណ្ឌទួលគោក រាជធានីភ្នំពេញ (គំរូ)",
    hours: "Sample: 10:00 – 22:00 (sample data)",
    hoursKm: "គំរូ៖ ១០:០០ – ២២:០០ (ទិន្នន័យគំរូ)",
  },
  {
    id: "c",
    name: "Lotus Cinema – Branch C",
    nameKm: "Lotus Cinema – សាខា C",
    address: "Sample Street 3, Siem Reap City, Siem Reap (sample)",
    addressKm: "ផ្លូវគំរូ ៣ ក្រុងសៀមរាប ខេត្តសៀមរាប (គំរូ)",
    hours: "Sample: 09:30 – 23:30 (sample data)",
    hoursKm: "គំរូ៖ ០៩:៣០ – ២៣:៣០ (ទិន្នន័យគំរូ)",
  },
];

// Google Maps search URL for a branch (English name + address).
export const mapsUrl = (b) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name}, ${b.address}`)}`;
