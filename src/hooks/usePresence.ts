"use client";

import { useEffect, useState } from "react";

/**
 * Keeps a panel mounted long enough to play its exit animation.
 *
 * - `rendered`: whether the element should be in the DOM.
 * - `state`: "open" | "closed" — pass to `data-state` so CSS can pick the
 *   enter / exit keyframes (see `.zc-drawer-*`, `.zc-overlay`, `.zc-drop`).
 */
export function usePresence(open: boolean, exitMs = 260) {
  const [rendered, setRendered] = useState(open);

  // Mount immediately when opening (state adjustment during render).
  if (open && !rendered) {
    setRendered(true);
  }

  useEffect(() => {
    if (open) return;
    const timeout = window.setTimeout(() => setRendered(false), exitMs);
    return () => window.clearTimeout(timeout);
  }, [open, exitMs]);

  return { rendered, state: open ? ("open" as const) : ("closed" as const) };
}

/** Locks page scroll while `locked` is true. */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}

