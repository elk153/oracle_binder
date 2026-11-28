import { createContext, useContext } from "react";
import type { UiLanguage } from "../../features/preferences/preferenceStorage.ts";

/** D-075: the interface language, shared like the theme (ThemeContext). */
type LanguageContextValue = {
  language: UiLanguage;
  setLanguage: (language: UiLanguage) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export { LanguageContext };

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
