import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { LanguageContext } from "./LanguageContext.ts";
import {
  LANGUAGE_STORAGE_KEY,
  deviceStorage,
  isUiLanguage,
  languageFromBrowser,
  readStored,
  writeStored,
  type UiLanguage,
} from "../../features/preferences/preferenceStorage.ts";

/**
 * D-075: holds the interface language. It starts from the language saved on
 * this device, else the browser's language when the app offers it, else
 * English; every change is saved on the device and sets <html lang>. The
 * translations (phase 3) follow this value.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<UiLanguage>(
    () =>
      readStored(deviceStorage(), LANGUAGE_STORAGE_KEY, isUiLanguage) ??
      languageFromBrowser(navigator.languages ?? [navigator.language]),
  );

  useEffect(() => {
    document.documentElement.lang = language;
    writeStored(deviceStorage(), LANGUAGE_STORAGE_KEY, language);
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
