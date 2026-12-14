// Each active branch (GET /api/branches) with its own not-yet-started showtimes.
// `started` and `branch` are set by the server; a showtime without an active branch is in no list.
export function branchOptions(branches, showtimes) {
  return branches.map((b) => ({
    ...b,
    shows: showtimes.filter((s) => !s.started && s.branch?.id === b.id),
  }));
}
