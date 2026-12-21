"use client";

import { useEffect, useState } from "react";

/**
 * Mobile-only focus mode for the relay game screens. While it is active the
 * page behind the game stops scrolling and Escape leaves the view, so the game
 * can own the whole viewport.
 */
export function useFocusMode() {
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    if (!focus) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setFocus(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [focus]);

  return { focus, setFocus };
}
