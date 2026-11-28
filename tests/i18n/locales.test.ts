// D-075: the translation files stay complete and consistent.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
//
// English (src/locales/en) is the source. Every other language must have the
// same namespaces and keys, the same {{placeholders}} in each string, and
// only $t(...) references to keys that exist.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../../src/locales");
const LANGUAGES = ["en", "fr", "nl", "de"];

type Tree = { [key: string]: string | Tree };

function load(language: string): Map<string, Map<string, string>> {
  const namespaces = new Map<string, Map<string, string>>();
  for (const file of readdirSync(join(ROOT, language)).filter((name) => name.endsWith(".json"))) {
    const tree = JSON.parse(readFileSync(join(ROOT, language, file), "utf8")) as Tree;
    const flat = new Map<string, string>();
    const walk = (node: Tree, prefix: string) => {
      for (const [key, value] of Object.entries(node)) {
        const path = prefix ? `${prefix}.${key}` : key;
        if (typeof value === "string") flat.set(path, value);
        else walk(value, path);
      }
    };
    walk(tree, "");
    namespaces.set(file.replace(/\.json$/, ""), flat);
  }
  return namespaces;
}

const all = new Map(LANGUAGES.map((language) => [language, load(language)]));
const english = all.get("en")!;
const placeholders = (text: string) => [...text.matchAll(/\{\{\s*(\w+)/g)].map((m) => m[1]).sort();
// i18next plural suffixes may differ between languages (e.g. _one/_other).
const base = (key: string) => key.replace(/_(zero|one|two|few|many|other)$/, "");

for (const language of LANGUAGES.filter((code) => code !== "en")) {
  test(`${language}: same namespaces and keys as English`, () => {
    const other = all.get(language)!;
    assert.deepEqual([...other.keys()].sort(), [...english.keys()].sort());
    for (const [namespace, keys] of english) {
      const theirs = other.get(namespace)!;
      assert.deepEqual(
        [...new Set([...theirs.keys()].map(base))].sort(),
        [...new Set([...keys.keys()].map(base))].sort(),
        `keys of ${namespace}`,
      );
    }
  });

  test(`${language}: same placeholders as English`, () => {
    for (const [namespace, keys] of english) {
      for (const [key, text] of keys) {
        const theirs = all.get(language)!.get(namespace)!.get(key);
        if (theirs === undefined) continue; // plural forms checked above
        assert.deepEqual(placeholders(theirs), placeholders(text), `${namespace}:${key}`);
      }
    }
  });
}

test("every $t(namespace:key) reference exists", () => {
  for (const [language, namespaces] of all) {
    for (const [namespace, keys] of namespaces) {
      for (const [key, text] of keys) {
        for (const [, refNamespace, refKey] of text.matchAll(/\$t\((?:(\w+):)?([\w.]+)/g)) {
          const target = namespaces.get(refNamespace ?? namespace);
          assert.ok(target?.has(refKey), `${language} ${namespace}:${key} → ${refNamespace ?? namespace}:${refKey}`);
        }
      }
    }
  }
});

test("Binder, Deck, Proxy and Mulligan stay English in every language", () => {
  const fixed = { binder: "Binder", binders: "Binders", deck: "Deck", decks: "Decks", proxy: "Proxy", proxies: "Proxies", mulligan: "Mulligan" };
  for (const language of LANGUAGES) {
    const glossary = all.get(language)!.get("glossary")!;
    for (const [key, word] of Object.entries(fixed)) assert.equal(glossary.get(key), word, `${language} glossary:${key}`);
  }
});
