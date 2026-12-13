// D-096: when a swipe down closes the bottom sheet of a pop-up on a phone
// (shouldDismiss in src/features/dialog/useSheetSwipe.ts).
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldDismiss } from "../../src/features/dialog/useSheetSwipe.ts";

test("a slow drag closes past a quarter of the sheet's height", () => {
  assert.equal(shouldDismiss(120, 500, 1000), false);
  assert.equal(shouldDismiss(130, 500, 1000), true);
});

test("a quick flick closes even when short", () => {
  assert.equal(shouldDismiss(80, 500, 100), true);
  assert.equal(shouldDismiss(40, 500, 100), false);
});

test("no movement never closes", () => {
  assert.equal(shouldDismiss(0, 500, 0), false);
});
