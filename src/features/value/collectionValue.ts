/*
 * D-076: the current value of the user's cards, from the Scryfall EUR prices
 * the app already receives. Plain functions (no React), tested in
 * tests/value/collectionValue.test.ts.
 *
 * Three figures, kept apart so cards owned are not mixed with cards not owned:
 * - owned: Binder copies still owned (in a binder, Loose or a deck);
 * - proxies: proxy deck entries;
 * - virtual: virtual deck entries.
 * A deck's "binder" entries point to owned copies, which are already counted
 * as owned, so they are not counted again.
 */

/** The price fields of a Scryfall card that the value needs. */
export type PricedCard = {
  id: string;
  prices?: { eur?: string | null; eur_foil?: string | null };
};

/** The fields of a `binder_cards` row that the value needs. */
export type ValuedCopy = {
  id: string;
  scryfall_id: string;
  status: string;
  finish: string | null;
};

/** The fields of a `deck_cards` row that the value needs. */
export type ValuedEntry = {
  scryfall_id: string;
  kind: string;
};

/** One figure: the sum of the priced cards, and how many had no price. */
export type ValueFigure = {
  total: number;
  count: number;
  withoutPrice: number;
};

export type ValueSummaryData = {
  owned: ValueFigure;
  proxies: ValueFigure;
  virtual: ValueFigure;
};

const FOIL_FINISHES = new Set(["Foil", "Etched foil"]);

function toAmount(value: string | null | undefined): number | null {
  if (!value) return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

/**
 * The EUR price of one card in a finish (the stored English name, e.g.
 * "Foil"). Foil and etched copies use `eur_foil`, falling back to `eur`
 * (Scryfall has no EUR etched price); other copies use `eur`. Null when the
 * card has no usable price.
 */
export function priceOf(card: PricedCard | undefined, finish: string | null = null): number | null {
  if (!card?.prices) return null;
  const normal = toAmount(card.prices.eur);
  if (finish && FOIL_FINISHES.has(finish)) {
    return toAmount(card.prices.eur_foil) ?? normal;
  }
  return normal;
}

export function emptyFigure(): ValueFigure {
  return { total: 0, count: 0, withoutPrice: 0 };
}

function add(figure: ValueFigure, price: number | null): void {
  figure.count += 1;
  if (price === null) figure.withoutPrice += 1;
  else figure.total += price;
}

/**
 * Adds up the given copies and deck entries. Pass only the copies and entries
 * that belong to the place being summarized (the whole collection, one binder,
 * one deck). Copies that are no longer owned (sold, lost, given away) are
 * skipped; deck entries of kind "binder" are skipped (their copy counts as
 * owned instead).
 */
export function summarizeValue(
  copies: readonly ValuedCopy[],
  entries: readonly ValuedEntry[],
  cardsById: ReadonlyMap<string, PricedCard>,
): ValueSummaryData {
  const summary: ValueSummaryData = {
    owned: emptyFigure(),
    proxies: emptyFigure(),
    virtual: emptyFigure(),
  };
  for (const copy of copies) {
    if (copy.status !== "owned") continue;
    add(summary.owned, priceOf(cardsById.get(copy.scryfall_id), copy.finish));
  }
  for (const entry of entries) {
    const figure =
      entry.kind === "proxy" ? summary.proxies : entry.kind === "virtual" ? summary.virtual : null;
    if (figure) add(figure, priceOf(cardsById.get(entry.scryfall_id)));
  }
  // Sums of decimal prices drift (0.1 + 0.2); round each total to cents.
  for (const figure of Object.values(summary)) {
    figure.total = Math.round(figure.total * 100) / 100;
  }
  return summary;
}
