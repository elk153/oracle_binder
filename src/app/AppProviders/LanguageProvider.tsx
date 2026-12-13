import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { LanguageContext } from "./LanguageContext.ts";
import i18n from "../../i18n/i18n.ts";
import { loadLanguage } from "../../i18n/loadLanguage.ts";
import {
  LANGUAGE_STORAGE_KEY,
  deviceStorage,
  initialLanguage,
  writeStored,
  type UiLanguage,
} from "../../features/preferences/preferenceStorage.ts";

/**
 * D-075: holds the interface language. It starts from the language saved on
 * this device, else the browser's language when the app offers it, else
 * English; every change is saved on the device, sets <html lang> and
 * switches the translations (i18n.ts).
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<UiLanguage>(initialLanguage);

  useEffect(() => {
    let current = true;
    document.documentElement.lang = language;
    writeStored(deviceStorage(), LANGUAGE_STORAGE_KEY, language);
    // The translations follow (D-075 phase 3) once the language's strings
    // are loaded (D-097); a quicker later choice wins. A failed download
    // keeps the current strings.
    loadLanguage(language).then(
      () => {
        if (current) void i18n.changeLanguage(language);
      },
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
