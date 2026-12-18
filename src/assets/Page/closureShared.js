// Pieces of the branch closure screens shared by Manager → Locations and Approvals.

export const ACTION_LABEL = {
  CLOSE_TEMP: { en: "Temporary closure", km: "បិទបណ្ដោះអាសន្ន" },
  REOPEN: { en: "Reopening", km: "បើកឡើងវិញ" },
};

// The server's own message (503 included: the tables are migrated on TEST, so show what the server says), plus a hint for
// the cases a user can act on. 403 is normal: the role is read from the database.
export function closureError(e, t) {
  const hint =
    e.code === "BRANCH_STATE" ? t("The branch already changed. The list was refreshed.", "សាខាបានប្តូររួចហើយ។ បានធ្វើបច្ចុប្បន្នភាពបញ្ជី។")
    : e.code === "REQUEST_PENDING" ? t("This branch already has an open request.", "សាខានេះមានសំណើដែលកំពុងរង់ចាំរួចហើយ។")
    : e.code === "ALREADY_DECIDED" ? t("Someone decided it first. The list was refreshed.", "មានអ្នកផ្សេងសម្រេចរួចហើយ។ បានធ្វើបច្ចុប្បន្នភាពបញ្ជី។")
    : e.status === 403 ? t("Your role is not allowed to do this.", "តួនាទីរបស់អ្នកមិនអនុញ្ញាតទេ។")
    : "";
  return hint ? `${e.message} — ${hint}` : e.message;
}
