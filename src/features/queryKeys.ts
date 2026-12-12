export const binderCopiesQueryKey = (userId?: string) =>
  ["binderCopies", userId] as const;

export const deckCardsQueryKey = (userId?: string) =>
  ["deckCards", userId] as const;

/**
 * The first part of every query key that holds the signed-in user's data
 * (D-088). AuthProvider removes them all on sign-out, so the next person on a
 * shared device does not see the last user's collection. A new user-owned
 * query must add its root here.
 *
 * "scryfallCollection" is public Scryfall data, but its keys list the card
 * ids of the user's Binder, Decks, Favorites and collection value.
 */
export const USER_QUERY_ROOTS = [
  "favorites",
  "binders",
  "binderCopies",
  "decks",
  "deckCards",
  "scryfallCollection",
] as const;
