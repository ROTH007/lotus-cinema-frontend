// Pure helpers for the Superadmin approval history: search, status filter and pages. No React here, so they are tested alone.

// Keeps decided requests whose status matches `status` ("ALL" keeps every status) and whose text contains `query`.
export function filterHistory(history, { query = "", status = "ALL" } = {}) {
  const q = query.trim().toLowerCase();
  return history.filter((r) => {
    if (status !== "ALL" && r.status !== status) return false;
    if (!q) return true;
    return [r.branchName, r.reason, String(r.requestedBy), String(r.decidedBy)].some((v) => String(v || "").toLowerCase().includes(q));
  });
}

// One page of items. The page is clamped to a valid range, so a filter that shrinks the list never shows an empty page.
export function pageOf(items, page, size) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  return { rows: items.slice(start, start + size), page: current, pages, total: items.length };
}
