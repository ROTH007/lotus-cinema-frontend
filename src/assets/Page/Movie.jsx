import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Play, Star, Calendar, Loader2, Film } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { MoviesAPI } from "../../api/client";
import PosterImage from "./common/PosterImage";

// Public "All movies" page. ARCHIVED movies are never requested, so they
// cannot show up here (they stay visible in Manager only).
const TABS = [
  { key: "all", en: "All", km: "ទាំងអស់" },
  { key: "now", en: "Now Showing", km: "កំពុងបញ្ចាំង" },
  { key: "soon", en: "Coming Soon", km: "នឹងមកដល់" },
];

function Movie() {
  const { t, isKhmer } = useLanguage();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((x) => x.key === params.get("tab")) ? params.get("tab") : "all";
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Movies + genres come from the database through the API
  const [nowShowing, setNowShowing] = useState([]);
  const [comingSoon, setComingSoon] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      MoviesAPI.list({ status: "NOW_SHOWING" }),
      MoviesAPI.list({ status: "COMING_SOON" }),
      MoviesAPI.genres(),
    ])
      .then(([now, soon, g]) => {
        setNowShowing(now);
        setComingSoon(soon);
        setGenres(g);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const byTab = { now: nowShowing, soon: comingSoon, all: [...nowShowing, ...comingSoon] };

  // Filter locally so typing stays instant
  const filteredMovies = byTab[tab].filter((movie) => {
    const matchesGenre = selectedGenre === "All" || (movie.genres || []).includes(selectedGenre);
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q || (movie.title || "").toLowerCase().includes(q) || (movie.titleKm || "").includes(searchQuery.trim());
    return matchesGenre && matchesSearch;
  });

  const genreLabel = (name) => {
    if (name === "All") return t("All", "ទាំងអស់");
    const g = genres.find((x) => x.name === name);
    return isKhmer && g?.nameKm ? g.nameKm : name;
  };

  const genreButtons = ["All", ...genres.map((g) => g.name)];
  const filtering = searchQuery.trim() !== "" || selectedGenre !== "All";
  const emptyText = filtering
    ? [t("No movies found", "រកមិនឃើញភាពយន្ត"), t("Try adjusting your search or filter", "សាកល្បងកែសម្រួលការស្វែងរក ឬតម្រងរបស់អ្នក")]
    : tab === "soon"
    ? [t("No upcoming movies yet", "មិនទាន់មានភាពយន្តនឹងមកដល់ទេ"), t("Check back soon.", "សូមត្រឡប់មកមើលម្តងទៀតឆាប់ៗ។")]
    : tab === "now"
    ? [t("Nothing is showing right now", "បច្ចុប្បន្នមិនមានភាពយន្តកំពុងបញ្ចាំងទេ"), t("Check back soon.", "សូមត្រឡប់មកមើលម្តងទៀតឆាប់ៗ។")]
    : [t("No movies yet", "មិនទាន់មានភាពយន្តទេ"), t("Check back soon.", "សូមត្រឡប់មកមើលម្តងទៀតឆាប់ៗ។")];

  return (
    <div className="bg-gradient-to-b from-gray-900 via-black to-gray-900 min-h-screen text-white pt-28 md:pt-[132px]">
      <div className="max-w-7xl mx-auto px-4 pb-12">
        <h1 className="text-3xl sm:text-5xl font-black text-center mb-2 bg-gradient-to-r from-red-500 to-purple-500 bg-clip-text text-transparent">
          {t("Movie Collection", "បណ្តុំភាពយន្ត")}
        </h1>
        <p className="text-gray-400 text-center mb-8">
          {t("Everything showing now and coming soon", "ភាពយន្តកំពុងបញ្ចាំង និងនឹងមកដល់ទាំងអស់")}
        </p>

        {/* Status tabs */}
        <div role="tablist" className="flex justify-center gap-2 sm:gap-3 mb-8 flex-wrap">
          {TABS.map((x) => {
            const on = tab === x.key;
            return (
              <button
                key={x.key}
                role="tab"
                aria-selected={on}
                onClick={() => setParams(x.key === "all" ? {} : { tab: x.key }, { replace: true })}
                className={`px-5 py-2.5 rounded-full text-sm font-bold transition ${
                  on ? "bg-red-600 text-white shadow-lg shadow-red-600/30" : "bg-gray-800/60 text-gray-300 hover:bg-gray-700 border border-gray-700"
                }`}
              >
                {t(x.en, x.km)}
                {!loading && !error && <span className="ml-1.5 text-xs opacity-80">({byTab[x.key].length})</span>}
              </button>
            );
          })}
        </div>

        {/* Search & genre filter */}
        <div className="mb-10">
          <div className="mb-6">
            <input
              type="text"
              placeholder={t("Search movies...", "ស្វែងរកភាពយន្ត...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full max-w-2xl mx-auto block px-6 py-3.5 bg-gray-800/50 border border-gray-700 rounded-full text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent backdrop-blur-sm"
            />
          </div>

          <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
            {genreButtons.map((genre) => (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                className={`px-4 sm:px-5 py-2 rounded-full font-semibold text-sm transition-all duration-300 ${
                  selectedGenre === genre
                    ? "bg-gradient-to-r from-red-600 to-purple-600 text-white shadow-lg shadow-red-500/50 scale-105"
                    : "bg-gray-800/50 text-gray-300 hover:bg-gray-700 border border-gray-700"
                }`}
              >
                {genreLabel(genre)}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-red-500" />
          </div>
        )}
        {error && (
          <p className="text-center text-red-400 py-10">
            {t("Could not load movies:", "មិនអាចទាញភាពយន្ត:")} {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <div className="mb-6 text-gray-400">
              {t("Showing", "បង្ហាញ")} <span className="text-white font-semibold">{filteredMovies.length}</span>{" "}
              {t("movies", "ភាពយន្ត")}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
              {filteredMovies.map((movie) => {
                const soon = movie.status === "COMING_SOON";
                return (
                  <Link
                    key={movie.id}
                    to={`/Detail/${movie.id}`}
                    className="group relative overflow-hidden rounded-xl bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 hover:border-red-500/50 transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-red-500/20"
                  >
                    <div className="relative aspect-[2/3] overflow-hidden">
                      <PosterImage
                        src={movie.poster}
                        alt={isKhmer && movie.titleKm ? movie.titleKm : movie.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Play className="w-5 h-5 text-red-500" />
                            <span className="text-sm font-semibold">
                              {soon ? t("View details", "មើលព័ត៌មាន") : t("Book Now", "កក់ឥឡូវ")}
                            </span>
                          </div>
                        </div>
                      </div>

                      {movie.rating != null && (
                        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-xs font-bold">{movie.rating}</span>
                        </div>
                      )}

                      {movie.genres?.[0] && (
                        <div className="absolute top-2 left-2 bg-red-600/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold">
                          {isKhmer && movie.genresKm?.[0] ? movie.genresKm[0] : movie.genres[0]}
                        </div>
                      )}
                    </div>

                    <div className="p-4">
                      <h3 className="font-bold text-sm md:text-base mb-1 line-clamp-2 group-hover:text-red-500 transition-colors">
                        {isKhmer && movie.titleKm ? movie.titleKm : movie.title}
                      </h3>
                      <div className="flex items-center gap-2 text-gray-400 text-xs">
                        <Calendar className="w-3 h-3" />
                        <span>{movie.releaseYear}</span>
                        <span
                          className={`ml-auto text-[10px] font-bold uppercase tracking-wide ${soon ? "text-gray-400" : "text-red-400"}`}
                        >
                          {soon ? t("Soon", "ឆាប់ៗ") : t("Now", "ឥឡូវ")}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {filteredMovies.length === 0 && (
              <div className="text-center py-20">
                <Film className="w-12 h-12 mx-auto mb-4 text-gray-600" />
                <h3 className="text-2xl font-bold mb-2">{emptyText[0]}</h3>
                <p className="text-gray-400">{emptyText[1]}</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Movie;
