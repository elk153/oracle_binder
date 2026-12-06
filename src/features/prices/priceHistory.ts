/*
 * D-078: reading one printing's price history from the mtg-price-history
 * static files (github.com/Louis1190/mtg-price-history). Pure functions only;
 * the fetching lives in usePriceHistory.ts.
 */

export const PRICE_HISTORY_SITE = "https://louis1190.github.io/mtg-price-history/";
/** The file format version this decoder understands. */
export const PRICE_HISTORY_VERSION = 1;
/** How many days the pop-up shows, ending at the file's `asOf`. */
export const PRICE_HISTORY_DAYS = 90;

/** Cardmarket trend, non-foil (`cm.n`) or foil (`cm.f`). */
export type PriceSeries = "cm.n" | "cm.f";

/** One day: days since 1970-01-01 (UTC) and the price in cents, or null without data. */
export type PricePoint = { day: number; cents: number | null };

export type PriceHistory = {
  /** The file's data date, as days since 1970-01-01. */
  asOfDay: number;
  points: PricePoint[];
};

export type PriceSummary = {
  low: { day: number; cents: number };
  high: { day: number; cents: number };
  first: { day: number; cents: number };
  last: { day: number; cents: number };
  /** Last minus first, in cents. */
  changeCents: number;
  /** Change in percent of the first price, or null when the first price is 0. */
  changePercent: number | null;
};

const MS_PER_DAY = 86_400_000;

/** "2026-12-06" as days since 1970-01-01, or null when it is not such a date. */
export function isoDateToDay(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / MS_PER_DAY;
}

/** Days since 1970-01-01 as "2026-12-06". */
export function dayToIsoDate(day: number): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** The shard file of a Scryfall id: `s/<first three characters>.json.gz`. */
export function shardPath(scryfallId: string): string {
  return `s/${scryfallId.slice(0, 3).toLowerCase()}.json.gz`;
}

/** The shard base URL from `site.json` (`"shards": ""` means the same site), or null when unreadable. */
export function shardBaseFromSite(site: unknown, siteUrl = PRICE_HISTORY_SITE): string | null {
  if (!isRecord(site) || site.v !== PRICE_HISTORY_VERSION) return null;
  const shards = site.shards;
  if (shards === undefined || shards === "") return siteUrl;
  if (typeof shards !== "string") return null;
  try {
    const url = new URL(shards, siteUrl).href;
    return url.endsWith("/") ? url : `${url}/`;
  } catch {
    return null;
  }
}

/**
 * Expands a record `[start, end, [offset, cents], …]` into one point per day
 * from start to end. Each change holds until the next one; `null` marks days
 * without data. Returns null when the record is malformed.
 */
export function decodeRecord(record: unknown): PricePoint[] | null {
  if (!Array.isArray(record) || record.length < 2) return null;
  const [start, end, ...changes] = record as unknown[];
  if (!isWholeNumber(start) || !isWholeNumber(end) || end < start) return null;

  const points: PricePoint[] = [];
  let current: number | null = null;
  let next = 0;
  for (let day = start; day <= end; day += 1) {
    while (next < changes.length) {
      const change = changes[next];
      if (!Array.isArray(change) || change.length !== 2) return null;
      const [offset, cents] = change as unknown[];
      if (!isWholeNumber(offset) || (cents !== null && !isWholeNumber(cents))) return null;
      if (start + offset > day) break;
      current = cents as number | null;
      next += 1;
    }
    points.push({ day, cents: current });
  }
  return points;
}

/**
 * The history of one printing's series from a parsed shard file. Returns
 * null when the file has another format version or no such series.
 */
export function readPriceHistory(
  shard: unknown,
  scryfallId: string,
  series: PriceSeries,
  days = PRICE_HISTORY_DAYS,
): PriceHistory | null {
  if (!isRecord(shard)) return null;
  const header = shard._;
  if (!isRecord(header) || header.v !== PRICE_HISTORY_VERSION) return null;
  const asOfDay = isoDateToDay(header.asOf);
  if (asOfDay === null) return null;

  const printing = shard[scryfallId];
  if (!isRecord(printing)) return null;
  const decoded = decodeRecord(printing[series]);
  if (!decoded) return null;

  const firstDay = asOfDay - days + 1;
  const points = decoded.filter((point) => point.day >= firstDay && point.day <= asOfDay);
  // Leading and trailing days without data add nothing to the chart.
  const firstWithData = points.findIndex((point) => point.cents !== null);
  if (firstWithData < 0) return null;
  let lastWithData = points.length - 1;
  while (points[lastWithData].cents === null) lastWithData -= 1;
  return { asOfDay, points: points.slice(firstWithData, lastWithData + 1) };
}

/** Lowest, highest, first and last price and the change; null without any price. */
export function summarizeHistory(points: readonly PricePoint[]): PriceSummary | null {
  const priced = points.filter(
    (point): point is { day: number; cents: number } => point.cents !== null,
  );
  if (priced.length === 0) return null;
  let low = priced[0];
  let high = priced[0];
  for (const point of priced) {
    if (point.cents < low.cents) low = point;
    if (point.cents > high.cents) high = point;
  }
  const first = priced[0];
  const last = priced[priced.length - 1];
  const changeCents = last.cents - first.cents;
  return {
    low,
    high,
    first,
    last,
    changeCents,
    changePercent: first.cents === 0 ? null : (changeCents / first.cents) * 100,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}
