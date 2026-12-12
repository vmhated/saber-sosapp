import { useSyncExternalStore } from "react";

// Missing in jsdom and very old browsers, which then simply get the regular motion.
const query = () => window.matchMedia?.("(prefers-reduced-motion: reduce)");

function subscribe(onChange: () => void) {
  const media = query();
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}

/**
 * True when the visitor asked for less motion. Unlike framer-motion's useReducedMotion, the first
 * render always matches the server, so it is safe for deciding what to render.
 */
export function useCalmMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => query()?.matches ?? false,
    () => false,
  );
}
