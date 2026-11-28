/*
 * D-075: numbers, prices and dates in the interface language, through the
 * browser's Intl formatting (e.g. "€2.16" in English, "2,16 €" in French).
 */

/** A Scryfall EUR price string ("2.16") as money, or null when missing. */
export function formatEur(value: string | null | undefined, language: string): string | null {
  if (!value) return null;
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return new Intl.NumberFormat(language, { style: "currency", currency: "EUR" }).format(amount);
}

/** A Scryfall date ("2026-11-02") as a short date, or the text unchanged when it is not one. */
export function formatDate(value: string | null | undefined, language: string): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  // Built from the parts so the date does not shift with the time zone.
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(date);
}

/** A moment in milliseconds (e.g. a query's `dataUpdatedAt`) as a short date, or null when not set. */
export function formatDay(timestamp: number | null | undefined, language: string): string | null {
  if (!timestamp) return null;
  return new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(new Date(timestamp));
}
