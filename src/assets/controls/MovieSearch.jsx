// Header movie search — icon that expands into a search box with a results
// dropdown. Uses the existing movie list (GET /api/movies); filtering is done
// in the browser. Only bookable movies (Now Showing / Coming Soon) are shown.
//
// ≥1280px the icon expands inline in the header. Below that the header has
// no free space, so the same search opens as a panel just under the header.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Loader2, Film } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { MoviesAPI } from "../../api/client";

const SEARCHABLE = ["NOW_SHOWING", "COMING_SOON"];
const MAX_RESULTS = 8;

// One shared fetch for every MovieSearch instance. The two statuses are
// requested in parallel (the full list includes archived films and is the
// slowest call), and the fetch starts in the background shortly after the
// page loads so results are usually ready before the first search.
let moviesPromise = null;
function loadMovies() {
  if (!moviesPromise) {
    moviesPromise = Promise.all(SEARCHABLE.map((status) => MoviesAPI.list({ status })))
      .then((lists) => lists.flat())
      .catch((e) => {
        moviesPromise = null; // allow a retry next time
        throw e;
      });
  }
  return moviesPromise;
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export default function MovieSearch({ onNavigate, idPrefix = "search" }) {
  const { t, isKhmer } = useLanguage();
  const navigate = useNavigate();
  const inline = useMediaQuery("(min-width: 1280px)");

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [movies, setMovies] = useState(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const listId = `${idPrefix}-results`;

  // warm the movie list in the background
  useEffect(() => {
    const id = setTimeout(() => {
      loadMovies()
        .then(setMovies)
        .catch(() => {});
    }, 1500);
    return () => clearTimeout(id);
  }, []);

  const openSearch = () => {
    setOpen(true);
    setFailed(false);
    loadMovies()
      .then(setMovies)
      .catch(() => setFailed(true));
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  // click outside / Escape closes
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => rootRef.current && !rootRef.current.contains(e.target) && close();
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !movies) return [];
    const score = (m) => {
      const en = (m.title || "").toLowerCase();
      const km = (m.titleKm || "").toLowerCase();
      if (!en.includes(q) && !km.includes(q)) return -1;
      return (en.startsWith(q) || km.startsWith(q) ? 2 : 0) + (m.status === "NOW_SHOWING" ? 1 : 0);
    };
    return movies
      .map((m) => [m, score(m)])
      .filter(([, s]) => s >= 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_RESULTS)
      .map(([m]) => m);
  }, [query, movies]);

  const go = (m) => {
    close();
    onNavigate?.();
    navigate(`/Detail/${m.id}`);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" && results.length) {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length) {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      go(results[active]);
    }
  };

  const showDropdown = open && query.trim().length > 0;
  const title = (m) => (isKhmer && m.titleKm ? m.titleKm : m.title);

  const input = (
    <input
      ref={inputRef}
      type="search"
      value={query}
      onChange={(e) => {
        setQuery(e.target.value);
        setActive(0);
      }}
      onKeyDown={onKeyDown}
      placeholder={t("Search movies…", "ស្វែងរកភាពយន្ត…")}
      role="combobox"
      aria-expanded={showDropdown}
      aria-controls={listId}
      aria-activedescendant={showDropdown && results[active] ? `${listId}-${results[active].id}` : undefined}
      aria-label={t("Search movies", "ស្វែងរកភាពយន្ត")}
      className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-gray-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
    />
  );

  const clearButton = (
    <button
      type="button"
      onClick={() => (query ? (setQuery(""), inputRef.current?.focus()) : close())}
      aria-label={query ? t("Clear search", "សម្អាតការស្វែងរក") : t("Close search", "បិទការស្វែងរក")}
      className="flex-none p-1 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
    >
      <X className="w-4 h-4" />
    </button>
  );

  const dropdown = (
    <div
      id={listId}
      role="listbox"
      className="max-h-[60vh] overflow-y-auto rounded-2xl bg-[#1A1A1A]/95 backdrop-blur-xl border border-white/10 shadow-[0_16px_40px_rgba(0,0,0,0.6)] p-1.5"
    >
      {!movies && !failed ? (
        <p className="flex items-center gap-2 px-3 py-4 text-sm text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin" /> {t("Loading movies…", "កំពុងផ្ទុកភាពយន្ត…")}
        </p>
      ) : failed ? (
        <p className="px-3 py-4 text-sm text-gray-400">
          {t("Couldn't load movies. Try again.", "មិនអាចផ្ទុកភាពយន្តបានទេ។ សូមព្យាយាមម្តងទៀត។")}
        </p>
      ) : results.length === 0 ? (
        <p className="flex items-center gap-2 px-3 py-4 text-sm text-gray-400">
          <Film className="w-4 h-4" /> {t("No movies found", "រកមិនឃើញភាពយន្តទេ")}
        </p>
      ) : (
        results.map((m, i) => {
          const selected = i === active;
          const soon = m.status === "COMING_SOON";
          return (
            <button
              key={m.id}
              id={`${listId}-${m.id}`}
              type="button"
              role="option"
              aria-selected={selected}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(m)}
              className={`w-full flex items-center gap-3 rounded-xl px-2 py-2 text-left border-l-2 transition ${
                selected ? "bg-red-600/15 border-red-600" : "border-transparent hover:bg-white/5"
              }`}
            >
              {m.poster ? (
                <img
                  src={m.poster}
                  alt=""
                  loading="lazy"
                  onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                  className="w-9 h-12 flex-none rounded-md object-cover bg-[#0D0D0D]"
                />
              ) : (
                <span className="w-9 h-12 flex-none rounded-md bg-[#0D0D0D] flex items-center justify-center">
                  <Film className="w-4 h-4 text-gray-600" />
                </span>
              )}
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white truncate">{title(m)}</span>
                <span className="block text-xs text-gray-400">
                  <span className={soon ? "text-gray-300" : "text-red-400"}>
                    {soon ? t("Coming Soon", "នឹងមកដល់") : t("Now Showing", "កំពុងបញ្ចាំង")}
                  </span>
                  {m.releaseYear ? ` · ${m.releaseYear}` : ""}
                </span>
              </span>
            </button>
          );
        })
      )}
    </div>
  );

  /* ---------- ≥1280px: expands inline in the header ---------- */
  if (inline) {
    return (
      <div ref={rootRef} className="relative">
        <div
          className={`flex items-center h-9 rounded-full border transition-all duration-300 ease-out ${
            open
              ? "w-60 bg-black/50 backdrop-blur-md border-white/20 pl-3 pr-1.5 gap-2"
              : "w-9 border-transparent justify-center"
          }`}
        >
          {open ? (
            <>
              <Search className="w-4 h-4 flex-none text-red-500" />
              {input}
              {clearButton}
            </>
          ) : (
            <button
              type="button"
              onClick={openSearch}
              aria-label={t("Search movies", "ស្វែងរកភាពយន្ត")}
              className="w-9 h-9 flex items-center justify-center rounded-full text-gray-200 hover:text-red-500 hover:bg-white/5 transition"
            >
              <Search className="w-5 h-5" />
            </button>
          )}
        </div>
        {showDropdown && <div className="absolute right-0 top-full mt-3 w-80 z-50">{dropdown}</div>}
      </div>
    );
  }

  /* ---------- <1280px: panel under the header ---------- */
  return (
    <div ref={rootRef}>
      <button
        type="button"
        onClick={() => (open ? close() : openSearch())}
        aria-label={t("Search movies", "ស្វែងរកភាពយន្ត")}
        aria-expanded={open}
        className={`w-9 h-9 flex items-center justify-center rounded-full transition ${
          open ? "text-red-500 bg-white/10" : "text-gray-200 hover:text-red-500 hover:bg-white/5"
        }`}
      >
        <Search className="w-5 h-5" />
      </button>
      <div
        className={`fixed top-[72px] inset-x-3 md:left-auto md:right-6 md:w-[420px] z-50 transition-all duration-200 ease-out ${
          open ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2 pointer-events-none"
        }`}
      >
        {open && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 h-11 rounded-2xl bg-[#1A1A1A]/95 backdrop-blur-xl border border-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.5)] pl-3.5 pr-2">
              <Search className="w-4 h-4 flex-none text-red-500" />
              {input}
              {clearButton}
            </div>
            {showDropdown && dropdown}
          </div>
        )}
      </div>
    </div>
  );
}
