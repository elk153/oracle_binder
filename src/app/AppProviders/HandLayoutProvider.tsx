import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { HandLayoutContext } from "./HandLayoutContext.ts";
import {
  DEFAULT_HAND_LAYOUT,
  HAND_LAYOUT_STORAGE_KEY,
  deviceStorage,
  isHandLayout,
  readStored,
  writeStored,
  type HandLayout,
} from "../../features/preferences/preferenceStorage.ts";

type HandLayoutProviderProps = {
  children: ReactNode;
};

/**
 * D-081: the small-screen layout of the hand of the day starts from the one
 * saved on this device (carousel when there is none); every change is saved
 * on the device. When signed in, PreferencesSync also saves it to the account.
 */
export function HandLayoutProvider({ children }: HandLayoutProviderProps) {
  const [handLayout, setHandLayout] = useState<HandLayout>(
    () => readStored(deviceStorage(), HAND_LAYOUT_STORAGE_KEY, isHandLayout) ?? DEFAULT_HAND_LAYOUT,
  );

  useEffect(() => {
    writeStored(deviceStorage(), HAND_LAYOUT_STORAGE_KEY, handLayout);
  }, [handLayout]);

  return (
    <HandLayoutContext.Provider value={{ handLayout, setHandLayout }}>
      {children}
    </HandLayoutContext.Provider>
  );
}
