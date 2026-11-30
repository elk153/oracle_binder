import { useOutletContext } from "react-router";

/**
 * What `App` hands to the page in its `<Outlet>` (React Router's outlet
 * context). A page reads it with `useAppOutlet()`.
 */
export type AppOutletContext = {
  /**
   * True once the first screen is done (D-071, `useBackgroundReady`). Work
   * that is not needed for the first screen waits for it, such as the Home
   * value dashboard's price requests (D-076).
   */
  isBackgroundReady: boolean;
};

export function useAppOutlet(): AppOutletContext {
  return useOutletContext<AppOutletContext>();
}
