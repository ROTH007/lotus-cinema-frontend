// Moves keyboard/screen-reader focus to a screen's heading when it appears.
import { useEffect, useRef } from "react";

export function useScreenFocus() {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
