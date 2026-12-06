import { useQuery } from "@tanstack/react-query";
import {
  PRICE_HISTORY_SITE,
  readPriceHistory,
  shardBaseFromSite,
  shardPath,
  type PriceHistory,
  type PriceSeries,
} from "./priceHistory.ts";

// D-078: the files change at most four times a day.
const STALE_TIME = 3 * 60 * 60 * 1000;

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/**
 * A shard is sent as `application/gzip`, so the browser does not unpack it.
 * The gzip signature is checked in case a server ever sends it unpacked.
 */
async function fetchGzipJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const isGzip = bytes[0] === 0x1f && bytes[1] === 0x8b;
  const stream = new Blob([bytes]).stream();
  const text = await new Response(
    isGzip ? stream.pipeThrough(new DecompressionStream("gzip")) : stream,
  ).text();
  return JSON.parse(text);
}

/**
 * One printing's Cardmarket price history. The site description and each
 * shard file are cached once (a shard serves every printing whose id starts
 * with the same three characters); nothing is fetched until `enabled`.
 * `data` is null when the printing has no history for that series.
 */
export default function usePriceHistory(
  scryfallId: string,
  series: PriceSeries,
  enabled: boolean,
) {
  const siteQuery = useQuery({
    queryKey: ["priceHistory", "site"],
    queryFn: async ({ signal }) => {
      const base = shardBaseFromSite(
        await fetchJson(new URL("site.json", PRICE_HISTORY_SITE).href, signal),
      );
      if (!base) throw new Error("Unsupported price history site");
      return base;
    },
    enabled,
    staleTime: STALE_TIME,
    retry: 1,
  });

  const path = shardPath(scryfallId);
  const shardQuery = useQuery({
    queryKey: ["priceHistory", "shard", siteQuery.data, path],
    queryFn: ({ signal }) => fetchGzipJson(new URL(path, siteQuery.data).href, signal),
    enabled: enabled && Boolean(siteQuery.data),
    staleTime: STALE_TIME,
    retry: 1,
  });

  const data: PriceHistory | null | undefined = shardQuery.isSuccess
    ? readPriceHistory(shardQuery.data, scryfallId, series)
    : undefined;

  return {
    data,
    isPending: enabled && !siteQuery.isError && !shardQuery.isError && data === undefined,
    isError: siteQuery.isError || shardQuery.isError,
  };
}
