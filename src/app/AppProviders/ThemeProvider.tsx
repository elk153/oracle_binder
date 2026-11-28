import { useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import { ThemeContext, type Theme } from "./ThemeContext.ts";
import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  deviceStorage,
  isTheme,
  readStored,
  writeStored,
} from "../../features/preferences/preferenceStorage.ts";

const themeColors: Record<Theme, string> = {
  dark: "#162a2b",
  light: "#e8edea",
};

type ThemeProviderProps = {
  children: ReactNode;
};

/**
 * The theme starts from the one saved on this device (D-075), dark when
 * there is none; every change is saved on the device. When signed in,
 * PreferencesSync also saves it to the account.
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(
    () => readStored(deviceStorage(), THEME_STORAGE_KEY, isTheme) ?? DEFAULT_THEME,
  );

  // A layout effect runs before the browser paints, so a saved light theme
  // is applied without a dark first frame.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeStored(deviceStorage(), THEME_STORAGE_KEY, theme);

    const themeColorMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (!themeColorMeta) {
      throw new Error('Missing the meta element with name="theme-color"');
    }

    themeColorMeta.content = themeColors[theme];
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
