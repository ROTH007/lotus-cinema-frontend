// One image for every movie poster / banner in the app.
// Shows a local placeholder (public/placeholders/) when the image is missing
// or fails to load, so a dead link never leaves a broken-image icon.
// The URL stored in the database is never changed.
import React, { useState } from "react";

const PLACEHOLDER = {
  poster: "/placeholders/poster.svg",
  banner: "/placeholders/banner.svg",
};

export default function PosterImage({ src, alt = "", kind = "poster", onError, className = "", ...rest }) {
  // Remember WHICH url failed (not just "failed"), so a new src gets a fresh try.
  const [failedSrc, setFailedSrc] = useState(null);
  const fallback = PLACEHOLDER[kind] || PLACEHOLDER.poster;
  const showPlaceholder = !src || failedSrc === src;

  return (
    <img
      src={showPlaceholder ? fallback : src}
      alt={alt}
      onError={() => {
        if (src && !showPlaceholder) {
          setFailedSrc(src);
          onError?.();
        }
      }}
      className={className}
      {...rest}
    />
  );
}
