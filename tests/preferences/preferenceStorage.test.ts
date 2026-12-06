// D-075: device storage, first-visit language and the sign-in rule.
// D-081: the hand layout is stored and synced the same way.
// D-083: so is the width at which the hand switches.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_HAND_BREAKPOINT,
  HAND_BREAKPOINT_STORAGE_KEY,
  HAND_LAYOUT_STORAGE_KEY,
  LANGUAGE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  isHandBreakpoint,
  isHandLayout,
  isTheme,
  isUiLanguage,
  languageFromBrowser,
  preferencesAtSignIn,
  readStored,
  readStoredHandBreakpoint,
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
  const device = { theme: "light", language: "fr", handLayout: "spotlight", handBreakpoint: 1020 } as const;
  const account = { theme: "dark", language: "de", handLayout: "carousel", handBreakpoint: 860 } as const;
  assert.deepEqual(preferencesAtSignIn(device, account), { use: account, save: false });
  assert.deepEqual(preferencesAtSignIn(device, null), { use: device, save: true });
});

test("reads a saved hand layout, and ignores the retired or unknown ones", () => {
  const storage = memoryStorage({ [HAND_LAYOUT_STORAGE_KEY]: "spotlight" });
  assert.equal(readStored(storage, HAND_LAYOUT_STORAGE_KEY, isHandLayout), "spotlight");
  const fan = memoryStorage({ [HAND_LAYOUT_STORAGE_KEY]: "fan" });
  assert.equal(readStored(fan, HAND_LAYOUT_STORAGE_KEY, isHandLayout), null, "the fan is not a small-screen layout");
});

test("the hand width is 620 to 1900 px in steps of 40, with 860 as default", () => {
  assert.equal(isHandBreakpoint(DEFAULT_HAND_BREAKPOINT), true);
  for (const valid of [620, 660, 860, 1020, 1900]) assert.equal(isHandBreakpoint(valid), true, `${valid}`);
  for (const invalid of [580, 870, 1940, 860.5, "860", null]) {
    assert.equal(isHandBreakpoint(invalid), false, `${invalid}`);
  }
});

test("reads a saved hand width, and ignores unreadable or invalid ones", () => {
  const read = (text: string) => readStoredHandBreakpoint(memoryStorage({ [HAND_BREAKPOINT_STORAGE_KEY]: text }));
  assert.equal(read("1020"), 1020);
  assert.equal(read("870"), null, "between two steps");
  assert.equal(read("1e3"), null);
  assert.equal(read(" 860"), null);
  assert.equal(readStoredHandBreakpoint(memoryStorage()), null);
  assert.equal(readStoredHandBreakpoint(throwing), null);
});
