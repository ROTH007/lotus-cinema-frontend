// Manager → Banner tab. Choose which movies the homepage banner shows and
// in what order. Saved to the database through PUT /api/banners.
// When nothing is chosen, the homepage shows the first Now Showing movies.
import React, { useEffect, useMemo, useState } from "react";
import { ArrowUp, ArrowDown, X, Plus, Loader2, Search, Film, RotateCcw, Check } from "lucide-react";
import { BannersAPI, MoviesAPI } from "../../api/client";

const MAX_BANNERS = 10;

const STATUS = {
  NOW_SHOWING: { en: "Now Showing", km: "កំពុងបញ្ចាំង", cls: "text-red-400" },
  COMING_SOON: { en: "Coming Soon", km: "នឹងមកដល់", cls: "text-gray-300" },
};

function Thumb({ movie, className = "" }) {
  const [broken, setBroken] = useState(false);
  const src = movie.banner || movie.poster;
  return (
    <div className={`relative overflow-hidden rounded-lg bg-gray-800 flex-none ${className}`}>
      {src && !broken ? (
        <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Film className="w-5 h-5 text-gray-600" />
        </div>
      )}
    </div>
  );
}

export default function ManagerBanners({ t }) {
  const [movies, setMovies] = useState(null); // all non-archived movies
  const [chosen, setChosen] = useState([]); // ordered movie ids
  const [savedIds, setSavedIds] = useState([]);
  const [custom, setCustom] = useState(false);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    Promise.all([BannersAPI.list(), MoviesAPI.list()])
      .then(([b, all]) => {
        setMovies(all.filter((m) => m.status !== "ARCHIVED"));
        const ids = b.movies.map((m) => m.id);
        setCustom(b.custom);
        setChosen(ids);
        setSavedIds(b.custom ? ids : []);
      })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  }, []);

  const byId = useMemo(() => new Map((movies || []).map((m) => [m.id, m])), [movies]);
  const dirty = !custom || chosen.join(",") !== savedIds.join(",");

  const available = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (movies || []).filter(
      (m) =>
        !chosen.includes(m.id) &&
        (!q || m.title.toLowerCase().includes(q) || (m.titleKm || "").toLowerCase().includes(q))
    );
  }, [movies, chosen, query]);

  if (!movies)
    return msg ? (
      <p className="text-red-400 text-sm">{msg.text}</p>
    ) : (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-red-500" />
      </div>
    );

  const move = (i, d) =>
    setChosen((c) => {
      const n = [...c];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });
  const remove = (id) => setChosen((c) => c.filter((x) => x !== id));
  const add = (id) => setChosen((c) => (c.length >= MAX_BANNERS ? c : [...c, id]));

  const save = async (ids) => {
    setSaving(true);
    setMsg(null);
    try {
      await BannersAPI.save(ids);
      if (ids.length) {
        setCustom(true);
        setSavedIds(ids);
        setMsg({ ok: true, text: t("Banner saved. The homepage now shows these movies.", "បានរក្សាទុក។ ទំព័រដើមបង្ហាញភាពយន្តទាំងនេះ។") });
      } else {
        // back to automatic: reload what the homepage will now show
        const b = await BannersAPI.list();
        setCustom(false);
        setSavedIds([]);
        setChosen(b.movies.map((m) => m.id));
        setMsg({ ok: true, text: t("Reset to automatic.", "បានកំណត់ទៅស្វ័យប្រវត្តិវិញ។") });
      }
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setSaving(false);
    }
  };

  const full = chosen.length >= MAX_BANNERS;

  return (
    <div className="space-y-6">
      {/* ---------- current banner list ---------- */}
      <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold">
              {t("Homepage banner", "បដាទំព័រដើម")}{" "}
              <span className="text-gray-500 font-normal text-sm">
                ({chosen.length}/{MAX_BANNERS})
              </span>
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              {custom
                ? t("Your chosen movies, in this order.", "ភាពយន្តដែលអ្នកបានជ្រើស តាមលំដាប់នេះ។")
                : t(
                    "Automatic: showing the first Now Showing movies. Change the list and save to choose your own.",
                    "ស្វ័យប្រវត្តិ៖ បង្ហាញភាពយន្តកំពុងបញ្ចាំងដំបូងៗ។ កែបញ្ជី ហើយរក្សាទុក ដើម្បីជ្រើសដោយខ្លួនឯង។"
                  )}
            </p>
          </div>
          <div className="flex gap-2">
            {custom && (
              <button
                type="button"
                disabled={saving}
                onClick={() => confirm(t("Go back to the automatic banner?", "ត្រឡប់ទៅបដាស្វ័យប្រវត្តិវិញ?")) && save([])}
                className="flex items-center gap-1.5 text-xs font-semibold bg-gray-800 text-gray-300 hover:text-white px-3 py-2 rounded-lg disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {t("Automatic", "ស្វ័យប្រវត្តិ")}
              </button>
            )}
            <button
              type="button"
              disabled={saving || !dirty || chosen.length === 0}
              onClick={() => save(chosen)}
              className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {t("Save banner", "រក្សាទុកបដា")}
            </button>
          </div>
        </div>

        {msg && (
          <p className={`text-xs mb-3 ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</p>
        )}

        {chosen.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">
            {t("No movies selected. Add movies below.", "មិនទាន់ជ្រើសភាពយន្ត។ បន្ថែមខាងក្រោម។")}
          </p>
        ) : (
          <ol className="space-y-2">
            {chosen.map((id, i) => {
              const m = byId.get(id);
              if (!m) return null;
              const st = STATUS[m.status];
              return (
                <li key={id} className="flex items-center gap-3 bg-gray-950/60 border border-gray-800 rounded-xl p-2">
                  <span className="w-6 text-center text-sm font-bold text-red-500">{i + 1}</span>
                  <Thumb movie={m} className="w-28 sm:w-36 aspect-[21/9]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{t(m.title, m.titleKm || m.title)}</p>
                    <p className="text-[11px] text-gray-400">
                      {st && <span className={st.cls}>{t(st.en, st.km)}</span>}
                      {!m.banner && (
                        <span className="text-yellow-500/80"> · {t("no wide banner image, uses poster", "គ្មានរូបបដា ប្រើផូស្ទ័រ")}</span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      aria-label={t("Move up", "ឡើងលើ")}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-25 disabled:hover:bg-transparent"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === chosen.length - 1}
                      aria-label={t("Move down", "ចុះក្រោម")}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-25 disabled:hover:bg-transparent"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(id)}
                      aria-label={t("Remove", "ដកចេញ")}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-gray-800"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* ---------- add movies ---------- */}
      <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-bold">{t("Add movies", "បន្ថែមភាពយន្ត")}</h3>
          <label className="flex items-center gap-2 bg-gray-950 border border-gray-800 rounded-lg px-3 h-9 w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Search movies…", "ស្វែងរកភាពយន្ត…")}
              className="bg-transparent text-sm flex-1 min-w-0 focus:outline-none"
            />
          </label>
        </div>
        {full && (
          <p className="text-xs text-yellow-500/80 mb-3">
            {t(`The banner is full (${MAX_BANNERS}). Remove one to add another.`, `បដាពេញហើយ (${MAX_BANNERS})។ ដកមួយចេញដើម្បីបន្ថែម។`)}
          </p>
        )}
        {available.length === 0 ? (
          <p className="text-sm text-gray-500 py-4 text-center">{t("No movies found", "រកមិនឃើញភាពយន្តទេ")}</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[520px] overflow-y-auto pr-1">
            {available.map((m) => {
              const st = STATUS[m.status];
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={full}
                  onClick={() => add(m.id)}
                  className="group text-left bg-gray-950/60 border border-gray-800 rounded-xl p-2 hover:border-red-600/60 transition disabled:opacity-40 disabled:hover:border-gray-800"
                >
                  <div className="relative">
                    <Thumb movie={m} className="w-full aspect-[21/9]" />
                    <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                      <Plus className="w-4 h-4" />
                    </span>
                  </div>
                  <p className="text-xs font-semibold truncate mt-2">{t(m.title, m.titleKm || m.title)}</p>
                  <p className="text-[10px]">{st && <span className={st.cls}>{t(st.en, st.km)}</span>}</p>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
