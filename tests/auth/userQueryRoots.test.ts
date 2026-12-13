// D-088: sign-out removes every query that holds the user's data
// (USER_QUERY_ROOTS in src/features/queryKeys.ts, used by AuthProvider).
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
//
// Finds every query key in src/ built from the user's id (`["name", user…`
// or `["name", userId]`) and checks that its first part is in the list, so a
// new user-owned query cannot be forgotten.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { USER_QUERY_ROOTS } from "../../src/features/queryKeys.ts";

function sourceFiles(dir: URL): URL[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? sourceFiles(new URL(`${entry.name}/`, dir))
      : /\.tsx?$/.test(entry.name)
        ? [new URL(entry.name, dir)]
        : [],
  );
}

const userKeyRoots = new Set<string>();
for (const file of sourceFiles(new URL("../../src/", import.meta.url))) {
  const source = readFileSync(file, "utf8");
  for (const match of source.matchAll(/\[\s*"([A-Za-z]+)",\s*(?:user\??\.id|userId)\b/g)) {
    userKeyRoots.add(match[1]);
  }
}

test("the scan finds the known user keys", () => {
  for (const root of ["favorites", "binders", "binderCopies", "decks", "deckCards"]) {
    assert.ok(userKeyRoots.has(root), `${root} is built from the user's id`);
  }
});

test("every query key built from the user's id is removed on sign-out", () => {
  const missing = [...userKeyRoots].filter(
    (root) => !(USER_QUERY_ROOTS as readonly string[]).includes(root),
  );
  assert.deepEqual(missing, [], `add these roots to USER_QUERY_ROOTS: ${missing.join(", ")}`);
});
