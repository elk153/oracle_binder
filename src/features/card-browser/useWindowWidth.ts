import { useCallback, useSyncExternalStore } from "react";

/**
 * D-083: whether the window is `maxWidth` px wide or less, the way a CSS
 * `(max-width: …px)` media query sees it; follows rotation and resizing.
 * Home uses it with the chosen switch width of the hand of the day (D-081:
 * 860 px by default, the app's mobile/desktop breakpoint in tokens.css).
 */
export function useIsWindowAtMost(maxWidth: number) {
  const query = `(max-width: ${maxWidth}px)`;
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/** D-083: the window's width in CSS px (as media queries measure it), kept current. */
export function useWindowWidth() {
  return useSyncExternalStore(subscribeResize, () => window.innerWidth);
}
