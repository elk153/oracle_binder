// D-074: which Scryfall routes the scanner asks for a set code and number.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"

import { test } from "node:test";
import assert from "node:assert/strict";
import { printingRoutes } from "../../src/features/scan/printingRoutes.ts";

const LINE = { setCode: "msc", collectorNumber: "806" };

test("no language or English: only the English printing", () => {
  assert.deepEqual(printingRoutes(LINE, null), ["cards/msc/806"]);
  assert.deepEqual(printingRoutes(LINE, "EN"), ["cards/msc/806"]);
});

test("a non-English language is asked first, English is the fallback", () => {
  assert.deepEqual(printingRoutes(LINE, "FR"), ["cards/msc/806/fr", "cards/msc/806"]);
  // Printed codes become Scryfall's: JP → ja, CS → zhs.
  assert.deepEqual(printingRoutes(LINE, "JP"), ["cards/msc/806/ja", "cards/msc/806"]);
  assert.deepEqual(printingRoutes(LINE, "CS"), ["cards/msc/806/zhs", "cards/msc/806"]);
});

test("an unknown code is ignored", () => {
  assert.deepEqual(printingRoutes(LINE, "XX"), ["cards/msc/806"]);
});

test("set code and number are URL-encoded", () => {
  assert.deepEqual(printingRoutes({ setCode: "plst", collectorNumber: "CLB-187" }, null), [
    "cards/plst/CLB-187",
  ]);
  assert.deepEqual(printingRoutes({ setCode: "a b", collectorNumber: "1/2" }, null), [
    "cards/a%20b/1%2F2",
  ]);
});
