import { createContext, useContext } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { HandLayout } from "../../features/preferences/preferenceStorage.ts";

type HandLayoutContextValue = {
  handLayout: HandLayout;
  setHandLayout: Dispatch<SetStateAction<HandLayout>>;
  /** D-083: Home shows the small-screen hand at and below this window width (px). */
  handBreakpoint: number;
  setHandBreakpoint: Dispatch<SetStateAction<number>>;
};

const HandLayoutContext = createContext<HandLayoutContextValue | null>(null);

export { HandLayoutContext };

/** D-081: the layout of the hand of the day on small screens; D-083: the width where it switches. */
export function useHandLayout() {
  const context = useContext(HandLayoutContext);
  if (!context) {
    throw new Error("useHandLayout must be used within a HandLayoutProvider");
  }

  return context;
}
