import { useMemo } from "react";
import {
  CARD_KINDS,
  COLORS,
  RARITIES,
  SORT_DIRS,
  SORT_KEYS,
  filterParsers,
} from "./filterParams.ts";
import type { UseQueryStatesReturn, inferParserType } from "nuqs";
import useScrollVisibility from "../../hooks/useScrollVisibility.ts";
import { useTranslation } from "react-i18next";
import { FILTER_CATEGORIES_BY_FEATURE } from "./filterCategories.ts";
import "../../locales/filters.ts";
import type { FilterFeature } from "./filterCategories.ts";
import {
  binderPlaceFilterValue,
  deckPlaceFilterValue,
} from "./types.ts";
import type { CardPlaces } from "./types.ts";
import "./CardFilters.css";

type Filters = inferParserType<typeof filterParsers>;

type Props = {
  filters: Filters;
  setFilters: UseQueryStatesReturn<typeof filterParsers>[1];
  onReset: () => void;
  shown: number;
  total: number;
  feature?: FilterFeature;
  layout?: "inline" | "floating";
  cardPlaces?: CardPlaces;
};

// Add the value if missing, remove it if present.
const toggle = <T extends string>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export default function CardFilters({
  filters,
  setFilters,
  onReset,
  shown,
  total,
  feature = "search",
  layout = "inline",
  cardPlaces,
}: Props) {
  const visible = useScrollVisibility({ threshold: 10, topGuard: 48 });
  const { t } = useTranslation("filters");
  const { t: tGlossary } = useTranslation("glossary");
  const placeOptions = useMemo(() => {
    const options = new Map<string, string>();
    for (const place of cardPlaces?.values() ?? []) {
      for (const binder of place.binders) {
        options.set(binderPlaceFilterValue(binder.id), t("placeBinder", { name: binder.name }));
      }
      for (const deck of place.decks) {
        options.set(deckPlaceFilterValue(deck.id), t("placeDeck", { name: deck.name }));
      }
    }
    return [...options].sort((a, b) => a[1].localeCompare(b[1]));
  }, [cardPlaces, t]);
  const categories = [
    ...FILTER_CATEGORIES_BY_FEATURE[feature],
    ...(cardPlaces && placeOptions.length ? (["place"] as const) : []),
    ...(cardPlaces ? (["kind"] as const) : []),
  ];
  const sortKeys = cardPlaces
    ? SORT_KEYS
    : SORT_KEYS.filter((key) => key !== "place");
  const activeSort = filters.sort === "place" && !cardPlaces ? null : filters.sort;
  const isVisible = layout !== "floating" || visible;

  return (
    <section
      className={`card-filters${layout === "floating" ? " card-filters--floating" : ""}${isVisible ? "" : " card-filters--hidden"}`}
      aria-label={t("label")}
    >
      <h2 className="card-filters__heading">{t("label")}</h2>
      {categories.includes("colors") && (
        <div className="card-filters__group" role="group" aria-label={t("colors")}>
          {COLORS.map((color) => (
            <button
              className="card-filters__control"
              key={color}
              type="button"
              aria-label={tGlossary(`color.${color}`)}
              title={tGlossary(`color.${color}`)}
              aria-pressed={filters.colors.includes(color)}
              onClick={() => setFilters({ colors: toggle(filters.colors, color) })}
            >
              {tGlossary(`color.${color}`)}
            </button>
          ))}
        </div>
      )}

      {categories.includes("rarity") && (
        <div className="card-filters__group" role="group" aria-label={t("rarity")}>
          {RARITIES.map((rarity) => (
            <button
              className="card-filters__control"
              key={rarity}
              type="button"
              aria-pressed={filters.rarity.includes(rarity)}
              onClick={() => setFilters({ rarity: toggle(filters.rarity, rarity) })}
            >
              {tGlossary(`rarity.${rarity}`)}
            </button>
          ))}
        </div>
      )}

      {categories.includes("type") && (
        <input
          className="card-filters__control"
          type="search"
          placeholder={t("type")}
          aria-label={t("typeLabel")}
          value={filters.type}
          onChange={(e) => setFilters({ type: e.target.value })}
        />
      )}

      {categories.includes("place") && (
        <div className="card-filters__group" role="group" aria-label={t("place")}>
          {placeOptions.map(([value, label]) => (
            <button
              className="card-filters__control"
              key={value}
              type="button"
              aria-pressed={filters.place.includes(value)}
              onClick={() =>
                setFilters({ place: toggle(filters.place, value) })
              }
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {categories.includes("kind") && (
        <div className="card-filters__group" role="group" aria-label={t("kind")}>
          {CARD_KINDS.map((kind) => (
            <button
              className="card-filters__control"
              key={kind}
              type="button"
              aria-pressed={filters.kind.includes(kind)}
              onClick={() =>
                setFilters({ kind: toggle(filters.kind, kind) })
              }
            >
              {tGlossary(`kind.${kind}`)}
            </button>
          ))}
        </div>
      )}

      {categories.includes("sort") && (
        <div className="card-filters__group">
          <select
            className="card-filters__control"
            aria-label={t("sortBy")}
            value={activeSort ?? ""}
            onChange={(e) =>
              setFilters({ sort: SORT_KEYS.find((key) => key === e.target.value) ?? null })
            }
          >
            <option value="">{t("sortDefault")}</option>
            {sortKeys.map((key) => (
              <option key={key} value={key}>
                {t(`sortKey.${key}`)}
              </option>
            ))}
          </select>
          <button
            className="card-filters__control"
            type="button"
            disabled={!activeSort}
            aria-label={filters.dir === "asc" ? t("sortDescending") : t("sortAscending")}
            onClick={() => setFilters({ dir: filters.dir === SORT_DIRS[0] ? "desc" : "asc" })}
          >
            {filters.dir === "asc" ? "↑" : "↓"}
          </button>
        </div>
      )}

      <p className="card-filters__count">
        {t("count", { shown, total })}
        <button className="card-filters__control" type="button" onClick={onReset}>
          {t("clear")}
        </button>
      </p>
    </section>
  );
}
