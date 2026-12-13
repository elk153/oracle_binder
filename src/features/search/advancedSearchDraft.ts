// D-096: the advanced search form's values and rules, kept free of React so
// they can be tested. AdvancedSearchForm (TanStack Form) holds a Draft while
// the person types; only Search copies it to the URL (D-050: one request per
// search, not one per keystroke).
import type { ScryfallSet } from "../card-browser/mulliganSets.ts";
import type {
  AdvancedColor,
  AdvancedRarity,
  AdvancedSearchFilters,
  ColorOperator,
  FormatFilter,
  IdentityOperator,
  SearchLanguage,
} from "./types.ts";

/** Prices stay strings here because an empty <input> is "", not null. */
export type Draft = {
  name: string;
  /** The set name as shown (a code typed directly is accepted too). */
  set: string;
  lang: SearchLanguage | "";
  text: string;
  type: string;
  flavor: string;
  colors: AdvancedColor[];
  colorsOp: ColorOperator;
  identity: AdvancedColor[];
  identityOp: IdentityOperator;
  mana: string;
  formats: FormatFilter[];
  rarity: AdvancedRarity[];
  priceMin: string;
  priceMax: string;
};

export const EMPTY_DRAFT: Draft = {
  name: "",
  set: "",
  lang: "",
  text: "",
  type: "",
  flavor: "",
  colors: [],
  colorsOp: "includes",
  identity: [],
  identityOp: "includes",
  mana: "",
  formats: [],
  rarity: [],
  priceMin: "",
  priceMax: "",
};

/** Builds the form's starting values from the filters currently in the URL. */
export function toDraft(
  filters: AdvancedSearchFilters,
  sets: readonly ScryfallSet[],
): Draft {
  const code = filters.s_set.toLocaleLowerCase();
  // The URL holds a set code; the field shows the set name when it is known.
  const set = sets.find((item) => item.code.toLocaleLowerCase() === code);
  return {
    name: filters.s_name,
    set: set?.name ?? filters.s_set,
    lang: filters.s_lang ?? "",
    text: filters.s_text,
    type: filters.s_type,
    flavor: filters.s_flavor,
    colors: filters.s_colors,
    colorsOp: filters.s_colors_op,
    identity: filters.s_identity,
    identityOp: filters.s_identity_op,
    mana: filters.s_mana,
    formats: filters.s_formats,
    rarity: filters.s_rarity,
    priceMin: filters.s_price_min === null ? "" : String(filters.s_price_min),
    priceMax: filters.s_price_max === null ? "" : String(filters.s_price_max),
  };
}

/**
 * The set code for what the Set field holds: "" when it is empty, undefined
 * when no set has that name or code (Scryfall's `set:` needs a code).
 */
export function setCodeFor(
  typed: string,
  sets: readonly ScryfallSet[],
): string | undefined {
  const wanted = typed.trim().toLocaleLowerCase();
  if (!wanted) return "";
  return sets.find(
    (item) =>
      item.name.toLocaleLowerCase() === wanted ||
      item.code.toLocaleLowerCase() === wanted,
  )?.code;
}

export function parsePrice(value: string): number | null {
  const price = Number.parseFloat(value);
  return value.trim() !== "" && Number.isFinite(price) && price >= 0
    ? price
    : null;
}

export function toggleItem<T>(list: readonly T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((current) => current !== item)
    : [...list, item];
}

/** The URL parameters for a draft whose set resolved to `setCode`. */
export function toFilters(draft: Draft, setCode: string): AdvancedSearchFilters {
  return {
    s_name: draft.name.trim(),
    s_set: setCode,
    s_lang: draft.lang || null,
    s_text: draft.text.trim(),
    s_type: draft.type.trim(),
    s_flavor: draft.flavor.trim(),
    s_colors: draft.colors,
    s_colors_op: draft.colorsOp,
    s_identity: draft.identity,
    s_identity_op: draft.identityOp,
    s_mana: draft.mana,
    s_formats: draft.formats,
    s_rarity: draft.rarity,
    s_price_min: parsePrice(draft.priceMin),
    s_price_max: parsePrice(draft.priceMax),
  };
}
