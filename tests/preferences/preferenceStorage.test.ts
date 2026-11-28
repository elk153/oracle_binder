// D-075: device storage, first-visit language and the sign-in rule.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  isTheme,
  isUiLanguage,
  languageFromBrowser,
  preferencesAtSignIn,
  readStored,
  writeStored,
} from "../../src/features/preferences/preferenceStorage.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    values,
  };
}

const throwing = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("full");
  },
};

test("reads a saved theme and language, and ignores anything else", () => {
  const storage = memoryStorage({ [THEME_STORAGE_KEY]: "light", [LANGUAGE_STORAGE_KEY]: "es" });
  assert.equal(readStored(storage, THEME_STORAGE_KEY, isTheme), "light");
  assert.equal(readStored(storage, LANGUAGE_STORAGE_KEY, isUiLanguage), null, "Spanish is not offered");
  assert.equal(readStored(memoryStorage(), THEME_STORAGE_KEY, isTheme), null);
});

test("blocked or full storage never throws", () => {
  assert.equal(readStored(throwing, THEME_STORAGE_KEY, isTheme), null);
  assert.equal(readStored(null, THEME_STORAGE_KEY, isTheme), null);
  assert.doesNotThrow(() => writeStored(throwing, THEME_STORAGE_KEY, "dark"));
  const storage = memoryStorage();
  writeStored(storage, LANGUAGE_STORAGE_KEY, "nl");
  assert.equal(storage.values.get(LANGUAGE_STORAGE_KEY), "nl");
});

test("a first visit follows the browser's first offered language", () => {
  assert.equal(languageFromBrowser(["fr-BE", "en"]), "fr");
  assert.equal(languageFromBrowser(["es-ES", "nl-NL", "en"]), "nl");
  assert.equal(languageFromBrowser(["DE"]), "de");
  assert.equal(languageFromBrowser(["es", "it"]), "en");
  assert.equal(languageFromBrowser([]), "en");
});

test("at sign-in the account wins; an empty account takes the device's", () => {
  const device = { theme: "light", language: "fr" } as const;
  const account = { theme: "dark", language: "de" } as const;
  assert.deepEqual(preferencesAtSignIn(device, account), { use: account, save: false });
  assert.deepEqual(preferencesAtSignIn(device, null), { use: device, save: true });
});
