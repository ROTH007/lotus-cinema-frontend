import React, { useState } from "react";

// Wide band at the top of the booking page: the movie's own banner image,
// dimmed, with its title. If the movie has no banner (or it fails to load),
// a blurred, dimmed copy of the poster is used instead.
// `cols` is the same grid template as the page below, so the title lines up
// with the seat-map column and the poster column can overlap the band.
export default function BookingHero({ title, banner, poster, cols }) {
  const [bannerOk, setBannerOk] = useState(true);
  const [posterOk, setPosterOk] = useState(true);
  const useBanner = banner && bannerOk;
  const bg = useBanner ? banner : poster;

  return (
    <section className="relative h-[230px] sm:h-[280px] lg:h-[380px] overflow-hidden bg-[#1A1A1A]">
      {bg && (
        <img
          src={bg}
          alt=""
          aria-hidden="true"
          onError={() => (useBanner ? setBannerOk(false) : setPosterOk(false))}
          className={`absolute inset-0 w-full h-full object-cover ${
            useBanner ? "opacity-60" : posterOk ? "opacity-40 blur-xl scale-110" : "hidden"
          }`}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D] via-[#0D0D0D]/40 to-black/50" />

      <div className="relative h-full max-w-6xl mx-auto px-4 sm:px-6 flex items-end pb-6 lg:pb-10">
        <div className={`w-full grid ${cols} gap-6 lg:gap-10 items-end`}>
          <div className="hidden lg:block" />
          <div className="flex items-end gap-4 min-w-0">
            {poster && posterOk && (
              <img
                src={poster}
                alt=""
                aria-hidden="true"
                className="lg:hidden w-16 sm:w-20 aspect-[2/3] object-cover rounded-md shadow-xl flex-none"
              />
            )}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold uppercase tracking-wide text-white leading-tight line-clamp-2 drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
              {title}
            </h1>
          </div>
        </div>
      </div>
    </section>
  );
}
