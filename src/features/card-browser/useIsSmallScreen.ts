import { useSyncExternalStore } from "react";

/**
 * D-081: the 860px mobile/desktop breakpoint listed in tokens.css, the same
 * one that switches the navbar to the bottom bar (CSS media queries cannot
 * read variables, so the value is repeated here).
 */
const SMALL_SCREEN_QUERY = "(max-width: 860px)";

function subscribeSmallScreen(onChange: () => void) {
  const query = window.matchMedia(SMALL_SCREEN_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Whether the window is 860 px wide or less; follows rotation and resizing. */
export default function useIsSmallScreen() {
  return useSyncExternalStore(subscribeSmallScreen, () => window.matchMedia(SMALL_SCREEN_QUERY).matches);
}
