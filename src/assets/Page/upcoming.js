// Which movies still have a showtime that has not started?
// `started` is set by the server (Phnom Penh time, server clock), so the device clock is not used.
// The API is passed in so this file can be tested in plain Node.

// A movie whose detail request fails is left out of the map: "unknown" is never hidden.
// shortcut: one request per movie, fine for tens of movies; add the data to by-date if the catalogue grows.
export async function loadUpcoming(moviesApi) {
  const movies = (await moviesApi.list()).filter((m) => m.status !== "ARCHIVED");
  const byId = new Map();
  await Promise.all(
    movies.map((m) =>
      moviesApi
        .get(m.id)
        .then((d) => byId.set(m.id, d.showtimes.filter((s) => !s.started)))
        .catch(() => {})
    )
  );
  const any = byId.size < movies.length || [...byId.values()].some((s) => s.length > 0);
  return { byId, any };
}

// Movies playing on `date`, without those whose showtimes that day have all started.
export function upcomingOn(list, upcoming, date) {
  return list.flatMap((m) => {
    const shows = upcoming.byId.get(m.id);
    if (!shows) return [m];
    const n = shows.filter((s) => s.show_date === date).length;
    return n ? [{ ...m, showCount: n }] : [];
  });
}

// Banner: Coming Soon films have no showtimes by nature, so they stay.
export function upcomingBanners(list, upcoming) {
  return list.filter(
    (m) => m.status === "COMING_SOON" || upcoming.byId.get(m.id)?.length !== 0
  );
}
