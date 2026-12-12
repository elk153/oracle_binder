import { useQuery } from "@tanstack/react-query";
import type { StaleTimeInSeconds } from "./getSecondsUntilNextLocalFour.ts";
import scryfallFetch from "../services/scryfallFetch.ts";


export default function useFetchUrl(
  dataPurpose: string,
  urlParam: string | null | undefined,
  staleTimeInSeconds: StaleTimeInSeconds = 86400,
) {
  return useQuery<unknown[], Error>({
    queryKey: ["fetchedUrl", dataPurpose, urlParam],
    queryFn: async ({ signal }) => {
      if (!urlParam) return [];

      // D-090: the app-wide Scryfall queue, status and error handling.
      const json = await scryfallFetch(urlParam, { signal });
      if (!Array.isArray(json.data)) {
        throw new Error("[API error] Response did not contain a data list");
      }

      return json.data;
    },
    staleTime:
      typeof staleTimeInSeconds === "function"
        ? (query) => 1000 * staleTimeInSeconds(query)
        : 1000 * staleTimeInSeconds,
  });
}
