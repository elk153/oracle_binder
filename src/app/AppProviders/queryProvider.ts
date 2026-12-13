import { QueryClient /*QueryClientProvider*/ } from "@tanstack/react-query";
import { retryDelay, shouldRetryQuery } from "../../services/scryfallFetch.ts";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Controls how long inactive queries remain in memory before garbage collection
      gcTime: 86400 * 1000, // 24h — must be >= persisted data's max age.
      // D-090: a Scryfall request is retried only on no response, 429 or 5xx,
      // waiting 1 s, 2 s, 4 s (or Scryfall's Retry-After). Other errors keep
      // TanStack's default of 3 retries. A hook can still set its own.
      retry: shouldRetryQuery,
      retryDelay,
    },
  },
});

export { queryClient };
