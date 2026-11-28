import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAppOutlet } from "../../app/backgroundReady.ts";
import useScryfallCardsForIds from "../../hooks/useScryfallCardsForIds.ts";
import { isCardBrowserCard, type CardBrowserCard } from "../card-browser/types.ts";
import { summarizeValue, type ValuedCopy, type ValuedEntry } from "./collectionValue.ts";
import ValueSummary from "./ValueSummary.tsx";

type Props = {
  /** The user's Binder copies (all statuses; disposed ones are skipped). */
  copies: readonly ValuedCopy[];
  /** The user's deck entries. */
  entries: readonly ValuedEntry[];
  /** True while the copies or deck entries are still loading. */
  isLoading: boolean;
};

/**
 * D-076: the value of the whole collection, above the hand of the day on
 * Home, for signed-in users (the page renders it only then). The page passes
 * the copies and deck entries it already loads; this component hydrates their
 * printings from Scryfall for the prices, but only after the first screen is
 * done (D-071), so Home shows the hand first.
 */
export default function HomeValueDashboard({ copies, entries, isLoading }: Props) {
  const { t } = useTranslation();
  const { isBackgroundReady } = useAppOutlet();

  const cardIds = useMemo(
    () =>
      [
        ...new Set([
          ...copies.filter((copy) => copy.status === "owned").map((copy) => copy.scryfall_id),
          ...entries
            .filter((entry) => entry.kind === "proxy" || entry.kind === "virtual")
            .map((entry) => entry.scryfall_id),
        ]),
      ].sort(),
    [copies, entries],
  );
  const cardsQuery = useScryfallCardsForIds(
    "collection-value",
    cardIds,
    isBackgroundReady && !isLoading,
    // A new copy changes the id list; keep the old figures until it loads.
    { keepPrevious: true },
  );

  const summary = useMemo(() => {
    if (isLoading) return null;
    // An empty collection needs no prices: show its zeros at once.
    if (cardIds.length > 0 && !cardsQuery.data) return null;
    const cardsById = new Map<string, CardBrowserCard>();
    for (const card of cardsQuery.data ?? []) {
      if (isCardBrowserCard(card)) cardsById.set(card.id, card);
    }
    return summarizeValue(copies, entries, cardsById);
  }, [cardIds.length, cardsQuery.data, copies, entries, isLoading]);

  return (
    <div className="home-value">
      <h2 className="home-value__title">{t("value.heading")}</h2>
      <ValueSummary
        summary={summary}
        label={t("value.heading")}
        pricesUpdatedAt={cardsQuery.dataUpdatedAt || undefined}
      />
    </div>
  );
}
