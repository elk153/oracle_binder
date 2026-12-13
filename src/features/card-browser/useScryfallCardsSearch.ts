import { useQuery } from "@tanstack/react-query";
import createApiClient, { type ApiParams, type ApiRecord } from "../../services/createApiClient.ts";

const scryfallClient = createApiClient("https://api.scryfall.com");

export default function useScryfallCardsSearch(
  routeParam: string | null | undefined,
  queryParam: ApiParams = {},
  seedParam = 0,
  staleTimeInSeconds = 86400,
) {
  return useQuery<ApiRecord[], Error>({
    queryKey: ["scryfallCards", routeParam, queryParam, seedParam],
    queryFn: ({ signal }) => scryfallClient.fetchData(routeParam ?? "", queryParam, signal),
    enabled: Boolean(routeParam),
    staleTime: 1000 * staleTimeInSeconds,
  });
}
