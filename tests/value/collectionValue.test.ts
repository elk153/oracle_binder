// D-076: collection value (src/features/value/collectionValue.ts).
//
// Run from the repository root (Node 22):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  priceOf,
  summarizeValue,
  type PricedCard,
  type ValuedCopy,
} from "../../src/features/value/collectionValue.ts";

const cards = new Map<string, PricedCard>([
  ["bolt", { id: "bolt", prices: { eur: "0.10", eur_foil: "1.50" } }],
  ["ring", { id: "ring", prices: { eur: "0.20", eur_foil: null } }],
  ["none", { id: "none", prices: { eur: null, eur_foil: null } }],
]);

function copy(id: string, scryfall_id: string, finish: string | null, status = "owned"): ValuedCopy {
  return { id, scryfall_id, finish, status };
}

test("priceOf uses eur for non-foil and eur_foil for foil and etched", () => {
  assert.equal(priceOf(cards.get("bolt")), 0.1);
  assert.equal(priceOf(cards.get("bolt"), "Non-foil"), 0.1);
  assert.equal(priceOf(cards.get("bolt"), "Foil"), 1.5);
  assert.equal(priceOf(cards.get("bolt"), "Etched foil"), 1.5);
});

test("priceOf falls back to eur when a foil has no foil price", () => {
  assert.equal(priceOf(cards.get("ring"), "Foil"), 0.2);
});

test("priceOf is null for a missing card, missing prices or a bad value", () => {
  assert.equal(priceOf(undefined), null);
  assert.equal(priceOf({ id: "x" }), null);
  assert.equal(priceOf(cards.get("none"), "Foil"), null);
  assert.equal(priceOf({ id: "x", prices: { eur: "n/a" } }), null);
});

test("summarizeValue adds owned copies with their finish and skips disposed ones", () => {
  const summary = summarizeValue(
    [
      copy("c1", "bolt", "Foil"),
      copy("c2", "bolt", null),
      copy("c3", "ring", "Non-foil"),
      copy("c4", "bolt", "Foil", "sold"),
    ],
    [],
    cards,
  );
  assert.deepEqual(summary.owned, { total: 1.8, count: 3, withoutPrice: 0 });
});

test("summarizeValue counts cards without a price apart, never as zero", () => {
  const summary = summarizeValue([copy("c1", "none", null), copy("c2", "unknown", null)], [], cards);
  assert.deepEqual(summary.owned, { total: 0, count: 2, withoutPrice: 2 });
});

test("summarizeValue splits proxies and virtual entries and skips binder entries", () => {
  const summary = summarizeValue(
    [copy("c1", "bolt", "Foil")],
    [
      { scryfall_id: "bolt", kind: "binder" },
      { scryfall_id: "bolt", kind: "proxy" },
      { scryfall_id: "ring", kind: "proxy" },
      { scryfall_id: "none", kind: "virtual" },
      { scryfall_id: "ring", kind: "virtual" },
    ],
    cards,
  );
  assert.deepEqual(summary.owned, { total: 1.5, count: 1, withoutPrice: 0 });
  assert.deepEqual(summary.proxies, { total: 0.3, count: 2, withoutPrice: 0 });
  assert.deepEqual(summary.virtual, { total: 0.2, count: 2, withoutPrice: 1 });
});

test("summarizeValue rounds totals to cents", () => {
  const summary = summarizeValue([copy("a", "bolt", null), copy("b", "ring", null)], [], cards);
  assert.equal(summary.owned.total, 0.3);
});
