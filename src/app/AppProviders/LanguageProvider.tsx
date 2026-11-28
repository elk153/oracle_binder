import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { LanguageContext } from "./LanguageContext.ts";
import i18n from "../../i18n/i18n.ts";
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
    document.documentElement.lang = language;
    // The translations follow (D-075 phase 3); every string is bundled, so
    // the change is immediate.
    void i18n.changeLanguage(language);
    writeStored(deviceStorage(), LANGUAGE_STORAGE_KEY, language);
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
