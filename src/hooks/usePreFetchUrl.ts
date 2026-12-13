import { useEffect } from "react";
import {
  useIsRestoring,
  useQueryClient,
} from "@tanstack/react-query";
import type { StaleTimeInSeconds } from "./getSecondsUntilNextLocalFour.ts";
import scryfallFetch from "../services/scryfallFetch.ts";


export default function usePreFetchUrl(
  dataPurpose: string,
  urlParam: string,
  staleTimeInSeconds: StaleTimeInSeconds = 86400,
) {
  const queryClient = useQueryClient();
  const isRestoring = useIsRestoring();

  useEffect(() => {
    if (isRestoring) return;

    void queryClient.prefetchQuery({
      queryKey: ["fetchedUrl", dataPurpose, urlParam],
      queryFn: async ({ signal }) => {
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
  }, [queryClient, dataPurpose, urlParam, staleTimeInSeconds, isRestoring]);
}
