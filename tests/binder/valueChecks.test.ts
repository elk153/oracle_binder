// D-085: the database's closed lists must match the app's own lists.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
//
// The CHECK constraints in the `*_value_checks.sql` migration copy the lists in
// src/features/binder/copyOptions.ts. A value added to the app but not to the
// database would make every save with it fail, so changing one without the
// other fails here. The 500-id cap is checked against MAX_BULK_IDS the same
// way (it is read from the file, because SelectionBar.tsx is a component).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  ACQUISITION_FORMATS,
  ACQUISITION_TYPES,
  CONDITIONS,
  FINISHES,
  LANGUAGES,
} from "../../src/features/binder/copyOptions.ts";

const migrationsDir = new URL("../../supabase/migrations/", import.meta.url);
const migrationName = readdirSync(migrationsDir).find((name) => name.endsWith("_value_checks.sql"));
assert.ok(migrationName, "the D-085 value_checks migration exists");
const migration = readFileSync(new URL(migrationName, migrationsDir), "utf8");

/** The quoted values of `<column> in (...)` in the binder_cards_<column>_known check. */
function databaseList(column: string): string[] {
  const match = migration.match(
    new RegExp(`binder_cards_${column}_known\\s+check \\([^]*?${column} in \\(([^)]*)\\)`),
  );
  assert.ok(match, `the migration has a ${column} list`);
  return [...match[1].matchAll(/'((?:[^']|'')*)'/g)].map((value) => value[1].replaceAll("''", "'"));
}

const sorted = (values: readonly string[]) => [...values].sort();

const lists: [string, readonly string[]][] = [
  ["condition", CONDITIONS],
  ["finish", FINISHES],
  ["language", LANGUAGES],
  ["acquisition_type", ACQUISITION_TYPES],
  ["acquisition_format", ACQUISITION_FORMATS],
  // COPY_STATUSES in BinderCopyForm.tsx (a component, so not imported here).
  ["status", ["owned", "sold", "lost", "given_away"]],
];

for (const [column, appList] of lists) {
  test(`the database ${column} list matches the app`, () => {
    assert.deepEqual(sorted(databaseList(column)), sorted(appList));
  });
}

test("the status list in BinderCopyForm matches", () => {
  const form = readFileSync(
    new URL("../../src/features/binder/BinderCopyForm.tsx", import.meta.url),
    "utf8",
  );
  assert.match(form, /COPY_STATUSES = \["owned", "sold", "lost", "given_away"\] as const/);
});

test("the bulk cap is the same in the database and the selection bar", () => {
  const bar = readFileSync(
    new URL("../../src/features/selection/SelectionBar.tsx", import.meta.url),
    "utf8",
  );
  const appCap = Number(bar.match(/export const MAX_BULK_IDS = (\d+);/)?.[1]);
  const caps = [...migration.matchAll(/cardinality\(p_\w+_ids\) > (\d+)/g)].map((m) => Number(m[1]));
  assert.equal(caps.length, 4, "all four bulk functions have a cap");
  for (const cap of caps) assert.equal(cap, appCap);
});
