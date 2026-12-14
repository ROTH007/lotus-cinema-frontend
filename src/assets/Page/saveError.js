// The server's own message for a failed save, or a short Khmer one when it sent none
// (no connection, or api/client.js filled in its generic text).
export const SAVE_FAILED = "មិនអាចរក្សាទុកបានទេ សូមព្យាយាមម្តងទៀត";
export const saveError = (e) =>
  e?.status && e.message && e.message !== "Something went wrong" ? e.message : SAVE_FAILED;
