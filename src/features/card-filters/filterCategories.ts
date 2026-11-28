export type FilterFeature = "search" | "advancedSearch" | "collection" | "decks";
export type FilterCategory =
  | "colors"
  | "rarity"
  | "type"
  | "sort"
  | "place"
  | "kind";

export const FILTER_CATEGORIES_BY_FEATURE: Record<
  FilterFeature,
  readonly FilterCategory[]
> = {
  search: ["colors", "rarity", "type", "sort"],
  advancedSearch: ["colors", "rarity", "type", "sort"],
  collection: ["colors", "rarity", "type"],
  decks: ["colors", "type"],
};

// The visible names of colors, rarities, kinds and sort keys are translations
// (D-075): glossary `color.*`, `rarity.*`, `kind.*` and filters `sortKey.*`.
