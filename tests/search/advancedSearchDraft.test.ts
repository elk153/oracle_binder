// D-096: the advanced search form's values and rules
// (src/features/search/advancedSearchDraft.ts), used by AdvancedSearchForm on
// TanStack Form. Search copies the draft to the URL with toFilters.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_DRAFT,
  parsePrice,
  setCodeFor,
  toDraft,
  toFilters,
  toggleItem,
} from "../../src/features/search/advancedSearchDraft.ts";
import type { ScryfallSet } from "../../src/features/card-browser/mulliganSets.ts";

const sets = [
  { code: "dsk", name: "Duskmourn: House of Horror" },
  { code: "fdn", name: "Foundations" },
] as ScryfallSet[];

test("the set field accepts a set name or code, any case", () => {
  assert.equal(setCodeFor("Foundations", sets), "fdn");
  assert.equal(setCodeFor("  duskmourn: house of horror ", sets), "dsk");
  assert.equal(setCodeFor("DSK", sets), "dsk");
  assert.equal(setCodeFor("", sets), "");
  assert.equal(setCodeFor("Nowhere", sets), undefined);
  assert.equal(setCodeFor("fdn", []), undefined);
});

test("an empty draft gives the URL defaults", () => {
  assert.deepEqual(toFilters(EMPTY_DRAFT, ""), {
    s_name: "",
    s_set: "",
    s_lang: null,
    s_text: "",
    s_type: "",
    s_flavor: "",
    s_colors: [],
    s_colors_op: "includes",
    s_identity: [],
    s_identity_op: "includes",
    s_mana: "",
    s_formats: [],
    s_rarity: [],
    s_price_min: null,
    s_price_max: null,
  });
});

test("URL filters go to the form and back unchanged; the set shows its name", () => {
  const filters = {
    ...toFilters(EMPTY_DRAFT, ""),
    s_name: "Bolt",
    s_set: "fdn",
    s_lang: "ja" as const,
    s_colors: ["R" as const],
    s_formats: ["modern:legal" as const],
    s_price_min: 0.5,
  };
  const draft = toDraft(filters, sets);
  assert.equal(draft.set, "Foundations");
  assert.equal(draft.priceMin, "0.5");
  assert.equal(draft.priceMax, "");
  assert.deepEqual(toFilters(draft, setCodeFor(draft.set, sets) ?? ""), filters);
});

test("an unknown set code stays visible as typed", () => {
  const draft = toDraft({ ...toFilters(EMPTY_DRAFT, ""), s_set: "zzz" }, sets);
  assert.equal(draft.set, "zzz");
});

test("text fields are trimmed on Search", () => {
  const filters = toFilters({ ...EMPTY_DRAFT, name: " Bolt ", type: " Instant ", text: " deals " }, "");
  assert.equal(filters.s_name, "Bolt");
  assert.equal(filters.s_type, "Instant");
  assert.equal(filters.s_text, "deals");
});

test("prices: empty, negative or not a number mean no limit", () => {
  assert.equal(parsePrice(""), null);
  assert.equal(parsePrice("-1"), null);
  assert.equal(parsePrice("abc"), null);
  assert.equal(parsePrice("0"), 0);
  assert.equal(parsePrice("2.5"), 2.5);
});

test("toggleItem adds a missing item and removes a present one", () => {
  assert.deepEqual(toggleItem(["W", "U"], "B"), ["W", "U", "B"]);
  assert.deepEqual(toggleItem(["W", "U"], "W"), ["U"]);
});
