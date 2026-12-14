// Manager → Showtimes: the halls of the chosen branch (GET /api/branches + /api/showtimes/meta/halls).
// No branch, or a branch not linked to a cinema, has no halls.
export const hallsOf = (halls, branch) =>
  branch?.cinemaId ? halls.filter((h) => Number(h.cinema_id) === branch.cinemaId) : [];

// The form's hall rows when a branch is picked: one row, first hall, default time and format.
export const freshRows = (halls) => [{ hallId: halls[0]?.hall_id || "", time: "18:30", screenType: "2D" }];
