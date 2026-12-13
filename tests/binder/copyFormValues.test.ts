// D-096: the copy form's values and rules (src/features/binder/copyFormValues.ts),
// used by BinderCopyForm on TanStack Form.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isValidPrice,
  isValidStorage,
  toCopyDraft,
  toCopyValues,
} from "../../src/features/binder/copyFormValues.ts";
import type { BinderCopy } from "../../src/features/binder/useBinderCopies.ts";

const savedCopy = {
  binder_id: "b1",
  status: "sold",
  acquisition_type: "Trade",
  acquisition_format: null,
  condition: "Near Mint",
  finish: null,
  language: "French",
  purchase_price: 2.5,
  acquired_at: "2026-11-03T00:00:00.000Z",
  location: null,
  notes: "Signed",
} as unknown as BinderCopy;

test("a new copy starts loose, owned, with the printing's language", () => {
  const draft = toCopyDraft(undefined, undefined, "Japanese");
  assert.equal(draft.storageLocation, "loose");
  assert.equal(draft.status, "owned");
  assert.equal(draft.language, "Japanese");
  assert.equal(draft.purchasePrice, "");
  assert.equal(draft.acquiredAt, "");
});

test("a saved copy fills the fields; a deck given by the caller wins", () => {
  const draft = toCopyDraft(savedCopy);
  assert.equal(draft.storageLocation, "binder:b1");
  assert.equal(draft.purchasePrice, "2.5");
  assert.equal(draft.acquiredAt, "2026-11-03");
  assert.equal(draft.acquisitionFormat, "");
  assert.equal(toCopyDraft(savedCopy, "d1").storageLocation, "deck:d1");
});

test("a draft goes back to the same row values", () => {
  const values = toCopyValues(toCopyDraft(savedCopy));
  assert.deepEqual(values, {
    binder_id: "b1",
    deck_id: null,
    status: "sold",
    acquisition_type: "Trade",
    acquisition_format: null,
    condition: "Near Mint",
    finish: null,
    language: "French",
    purchase_price: 2.5,
    acquired_at: "2026-11-03T00:00:00.000Z",
    location: null,
    notes: "Signed",
  });
});

test("storage maps to binder_id or deck_id; text is trimmed, empty is null", () => {
  const draft = { ...toCopyDraft(), storageLocation: "deck:d9", location: "  ", notes: " box 3 " };
  const values = toCopyValues(draft);
  assert.equal(values.binder_id, null);
  assert.equal(values.deck_id, "d9");
  assert.equal(values.location, null);
  assert.equal(values.notes, "box 3");
});

test("price: empty or 0 or more is valid", () => {
  for (const value of ["", "  ", "0", "1.25", "300"]) assert.equal(isValidPrice(value), true, value);
  for (const value of ["-1", "abc", "Infinity"]) assert.equal(isValidPrice(value), false, value);
});

test("a deck needs an owned copy; loose and binders take any status", () => {
  assert.equal(isValidStorage("deck:d1", "owned"), true);
  assert.equal(isValidStorage("deck:d1", "sold"), false);
  assert.equal(isValidStorage("binder:b1", "lost"), true);
  assert.equal(isValidStorage("loose", "given_away"), true);
});
