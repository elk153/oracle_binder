import { lazy, Suspense, useCallback, useMemo, type CSSProperties } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { Trans, useTranslation } from "react-i18next";
import "../../locales/cards.ts";
import CardFilters from "../card-filters/CardFilters.tsx";
import { useCardsTable } from "../card-filters/useCardsTable.ts";
import CardTile from "./CardTile.tsx";
import PrintBox from "./PrintBox.tsx";
import PrintInfo from "./PrintInfo.tsx";
import CardDetailsOverlay from "./CardDetailsOverlay.tsx";
import SmallScreenHand from "./SmallScreenHand.tsx";
import { useIsWindowAtMost } from "./useWindowWidth.ts";
import { useHandLayout } from "../../app/AppProviders/HandLayoutContext.ts";
import type { CardAction, CardBrowserCard } from "./types.ts";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import useFavoriteCardAction from "../favorites/useFavoriteCardAction.ts";
import useBinderManagement from "../binder/useBinderManagement.ts";
import type { BinderCopy } from "../binder/useBinderCopies.ts";
import useDeckManagement from "../decks/useDeckManagement.ts";
import { useNotify } from "../notifications/NotificationContext.ts";
import { createDeckEntryActions } from "../decks/deckEntryActions.ts";
import useCardBrowserResults from "./useCardBrowserResults.ts";
import SearchControls from "../search/SearchControls.tsx";
import type { CardPlaceEntry, CardPlaces } from "../card-filters/types.ts";
import HomeValueDashboard from "../value/HomeValueDashboard.tsx";
import { lazyParts } from "../../app/lazyPages.ts";
import "./CardBrowserPage.css";

// D-097: the add-copy pop-up (form kit, TanStack Form) loads in idle time
// after the first screen (preloadLikelyCode), or when first opened.
const BinderCopyDialog = lazy(lazyParts.binderCopyDialog);

type DeckEntryKind = "binder" | "proxy" | "virtual";

function isDeckEntryKind(kind: string): kind is DeckEntryKind {
  return ["binder", "proxy", "virtual"].some(
    (supportedKind) => supportedKind === kind,
  );
}

type CardBrowserPageProps = {
  mode?: "search" | "mulligan";
};

// The action names in the cards namespace (D-075).
const ACTION_KEYS = {
  favorite: "actions.favorites",
  binder: "actions.binder",
  deck: "actions.decks",
} as const satisfies Record<CardAction, string>;

export default function CardBrowserPage({ mode = "search" }: CardBrowserPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { pathname } = location;
  const { user, isLoading: isAuthLoading } = useAuth();
  const favorites = useFavoriteCardAction();
  const {
    favoriteIds,
    ids: favoriteIdList,
    isLoading: areFavoritesLoading,
    error: favoritesError,
    realtimeError: favoritesRealtimeError,
  } = favorites;
  // Messages go to the app-wide notification stack (D-080).
  const notify = useNotify();
  const { t } = useTranslation("cards");
  const { t: tGlossary } = useTranslation("glossary");
  const binder = useBinderManagement();
  const decks = useDeckManagement();
  const { handLayout, handBreakpoint } = useHandLayout();
  // D-083: the small-screen hand at and below the width chosen in the preferences.
  const isSmallScreen = useIsWindowAtMost(handBreakpoint);
  const cardId = searchParams.get("card");
  const {
    searchQuery,
    nameSuggestions,
    nameSuggestionsError,
    isRandomRoute,
    isPersonalSearch,
    showsPrintings,
    setsQuery,
    invalidSetData,
    mulliganSet,
    routeParam,
    cardSource,
    cards,
    invalidCardData,
    personalCardsError,
  } = useCardBrowserResults({
    mode,
    pathname,
    searchParams,
    user,
    favoriteIds,
    favoriteIdList,
    areFavoritesLoading,
    favoritesError,
    favoritesRealtimeError,
    binderCopies: binder.copies.copies,
    areBinderCopiesLoading: binder.copies.isLoading,
    binderCopiesError: binder.copies.error,
    deckCards: decks.deckCards,
    areDecksLoading: decks.isLoading,
    deckCardsError: decks.error,
  });
  const personalCardPlaces = useMemo<CardPlaces>(() => {
    const places = new Map<string, CardPlaceEntry>();
    const getPlaces = (scryfallId: string) => {
      const current = places.get(scryfallId);
      if (current) return current;
      const next: CardPlaceEntry = {
        favorite: false,
        binders: [],
        decks: [],
      };
      places.set(scryfallId, next);
      return next;
    };

    for (const id of favoriteIdList) {
      getPlaces(id).favorite = true;
    }

    const assignedCopyIds = new Set(
      decks.deckCards.flatMap((entry) =>
        entry.binder_card_id ? [entry.binder_card_id] : [],
      ),
    );
    for (const copy of binder.copies.copies) {
      if (copy.status !== "owned") continue;
      const entry = getPlaces(copy.scryfall_id);
      if (copy.binder_id) {
        const binderFolder = binder.binders.find(
          (item) => item.id === copy.binder_id,
        );
        if (binderFolder) {
          entry.binders.push({ id: binderFolder.id, name: binderFolder.name });
        }
      } else if (!assignedCopyIds.has(copy.id)) {
        entry.binders.push({ id: "loose", name: tGlossary("loose") });
      }
    }

    for (const deckCard of decks.deckCards) {
      if (!isDeckEntryKind(deckCard.kind)) continue;
      const deck = decks.decks.find((item) => item.id === deckCard.deck_id);
      if (!deck) continue;
      getPlaces(deckCard.scryfall_id).decks.push({
        id: deck.id,
        name: deck.name,
        kind: deckCard.kind,
      });
    }

    return places;
  }, [
    favoriteIdList,
    binder.copies.copies,
    binder.binders,
    decks.deckCards,
    decks.decks,
    tGlossary,
  ]);
  const cardPlaces =
    isPersonalSearch && !binder.bindersLoading && !decks.isLoading
      ? personalCardPlaces
      : undefined;
  const { table, filters, setFilters, resetFilters } = useCardsTable(cards, cardPlaces);
  const rows = table.getRowModel().rows;
  const cardsById = useMemo(
    () => new Map(cards.map((card) => [card.id, card])),
    [cards],
  );
  const orderedCards = rows.map((row) => {
    const card = cardsById.get(row.original.id);
    if (!card) throw new Error(`Filtered card ${row.original.id} was not in the cached result.`);
    return card;
  });
  const total = cards.length;

  // D-082: Collection search shows, above each printing, how many the user
  // owns (copies, wherever they are) and has as proxies and virtual entries.
  const placeCounts = useMemo(() => {
    const counts = new Map<string, { owned: number; proxies: number; virtual: number }>();
    const countsOf = (id: string) => {
      const current = counts.get(id) ?? { owned: 0, proxies: 0, virtual: 0 };
      counts.set(id, current);
      return current;
    };
    for (const copy of binder.copies.copies) {
      if (copy.status === "owned") countsOf(copy.scryfall_id).owned += 1;
    }
    for (const entry of decks.deckCards) {
      if (entry.kind === "proxy") countsOf(entry.scryfall_id).proxies += 1;
      if (entry.kind === "virtual") countsOf(entry.scryfall_id).virtual += 1;
    }
    return counts;
  }, [binder.copies.copies, decks.deckCards]);

  function placeText(id: string) {
    const counts = placeCounts.get(id);
    if (!counts) return "";
    return [
      counts.owned > 0 ? t("place.owned", { count: counts.owned }) : null,
      counts.proxies > 0 ? t("place.proxies", { count: counts.proxies }) : null,
      counts.virtual > 0 ? t("place.virtual", { count: counts.virtual }) : null,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  // Pushes a history entry, so Back returns to the previous card or page.
  function openCardById(id: string) {
    const next = new URLSearchParams(searchParams);
    next.set("card", id);
    setSearchParams(next, { preventScrollReset: true });
  }

  function openCard(card: CardBrowserCard) {
    openCardById(card.id);
  }

  const closeDetails = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete("card");
    setSearchParams(next, { preventScrollReset: true });
  }, [searchParams, setSearchParams]);

  function showActionNotice(action: CardAction, card: CardBrowserCard) {
    const nextPath = `${location.pathname}${location.search}${location.hash}`;
    const signIn = { link: { label: t("notices.signIn"), to: `/v2/login?next=${encodeURIComponent(nextPath)}` } };

    if (action === "binder") {
      if (!user) {
        notify.info(t("notices.signInBinder"), signIn);
      }
      return;
    }

    if (action === "deck") {
      if (!user) {
        notify.info(t("notices.signInDecks"), signIn);
      }
      return;
    }

    if (action !== "favorite") {
      notify.info(t("notices.underConstruction", { label: t(ACTION_KEYS[action]), name: card.name }));
      return;
    }

    if (!user) {
      notify.info(t("notices.signInFavorite", { name: card.name }), signIn);
      return;
    }

    favorites.toggleCardFavorite(card, user.id, {
      onSuccess: (wasFavorite) =>
        notify.info(
          wasFavorite
            ? t("notices.removedFavorite", { name: card.name })
            : t("notices.addedFavorite", { name: card.name }),
        ),
      onError: (error) =>
        notify.error(
          t("notices.favoriteFailed", { name: card.name, message: error.message }),
        ),
    });
  }

  const favoriteActionDisabled =
    isAuthLoading ||
    areFavoritesLoading ||
    Boolean(favoritesError) ||
    favorites.isPending;
  const binderActionDisabled =
    isAuthLoading ||
    binder.bindersLoading ||
    binder.copies.isLoading ||
    decks.isLoading ||
    Boolean(binder.bindersError) ||
    Boolean(binder.copies.error) ||
    Boolean(decks.error) ||
    binder.isPending;
  const binderCopyProps = {
    binders: binder.binders,
    isBinderPending: binderActionDisabled,
    canManageBinder: Boolean(user),
    onAddBinderCopy: binder.requestAdd,
    onUpdateBinderCopy: (copy: BinderCopy, values: Parameters<typeof binder.updateCopy>[1]) =>
      binder.updateCopy(copy, values),
    onDisposeBinderCopy: (copy: BinderCopy, status: "sold" | "lost" | "given_away") =>
      binder.disposeCopy(copy.id, status),
    onRestoreBinderCopy: (copy: BinderCopy) => binder.restoreCopy(copy.id),
    onDeleteBinderCopy: (copy: BinderCopy) => binder.deleteCopy(copy.id),
  };
  const deckActionProps = {
    deckActions: decks,
    // D-079 take-out actions in the deck popover, with Undo in this notice.
    deckEntryActions: createDeckEntryActions({
      decks,
      binders: binder.binders,
      disposeCopies: binder.copies.disposeCopies.mutateAsync,
      notify,
    }),
    canManageDeck: Boolean(user),
  };

  return (
    <section className="page card-browser-page">
      {mode === "search" && !isRandomRoute && (
        <header className="card-browser__heading">
          <SearchControls
            key={searchQuery}
            query={searchQuery}
            nameSuggestions={nameSuggestions}
            nameSuggestionsError={nameSuggestionsError}
          />
          {isPersonalSearch && (
            <p className="card-browser__intro">
              {user
                ? searchQuery
                  ? t("browser.collectionIntroFor", { query: searchQuery })
                  : t("browser.collectionIntro")
                : t("browser.signInCollection")}
            </p>
          )}
        </header>
      )}

      {/* D-076: the collection value, above the hand, on Home only. */}
      {mode === "mulligan" && user && (
        <HomeValueDashboard
          copies={binder.copies.copies}
          entries={decks.deckCards}
          isLoading={binder.copies.isLoading || decks.isLoading}
        />
      )}

      {isRandomRoute && (
        <header className="page__heading hand__heading">
          {/* The set's name is the title, under a "Hand of the day" label;
              until the set is known, "Hand of the day" is the title. */}
          {mulliganSet ? (
            <>
              <p className="hand__label">{tGlossary("handOfTheDay")}</p>
              <h1 className="page__title">{mulliganSet.name}</h1>
            </>
          ) : (
            <h1 className="page__title">{tGlossary("handOfTheDay")}</h1>
          )}
        </header>
      )}

      {isRandomRoute && setsQuery.isLoading && (
        <p className="page__message card-browser__message" role="status">
          {t("browser.choosingSet")}
        </p>
      )}

      {isRandomRoute && setsQuery.error && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.setsFailed", { message: setsQuery.error.message })}
        </p>
      )}

      {isRandomRoute && invalidSetData && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.setsInvalid")}
        </p>
      )}

      {isRandomRoute &&
        !setsQuery.isLoading &&
        !setsQuery.error &&
        !invalidSetData &&
        !mulliganSet && (
          <p className="page__message card-browser__message" role="status">
            {t("browser.noMulliganSets")}
          </p>
        )}

      {cardSource.isLoading && (
        <p className="page__message card-browser__message" role="status">
          {isRandomRoute ? t("browser.choosingSeven") : t("browser.loadingCards")}
        </p>
      )}

      {cardSource.error && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t(isRandomRoute || cards.length === 0 ? "browser.cardsFailed" : "browser.moreCardsFailed", {
            message: cardSource.error.message,
          })}
        </p>
      )}

      {user && favoritesError && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.favoritesFailed", { message: favoritesError.message })}
        </p>
      )}
      {user && favoritesRealtimeError && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.favoritesDelayed", { message: favoritesRealtimeError.message })}
        </p>
      )}
      {user && personalCardsError && !cardSource.error && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.ownedFailed", { message: personalCardsError.message })}
        </p>
      )}
      {user && binder.copies.error && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.binderCopiesFailed", { message: binder.copies.error.message })}
        </p>
      )}
      {user && binder.bindersError && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.bindersFailed", { message: binder.bindersError.message })}
        </p>
      )}
      {user && binder.realtimeError && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.binderDelayed", { message: binder.realtimeError.message })}
        </p>
      )}
      {user && decks.error && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.decksFailed", { message: decks.error.message })}
        </p>
      )}

      {invalidCardData && (
        <p className="page__message page__message--error card-browser__message" role="alert">
          {t("browser.cardsInvalid")}
        </p>
      )}

      {!user && isPersonalSearch && (
        <p className="page__message card-browser__message" role="status">
          {/* Trans keeps the link inside the translated sentence: <link> in
              the string becomes this Link. */}
          <Trans
            t={t}
            i18nKey="browser.signInToSearch"
            components={{
              link: <Link to={`/v2/login?next=${encodeURIComponent(`${location.pathname}${location.search}`)}`} />,
            }}
          />
        </p>
      )}

      {!cardSource.isLoading && !cardSource.error && !invalidCardData && (routeParam || isPersonalSearch) && total === 0 && (
        <p className="page__message card-browser__message">{t("browser.noCards")}</p>
      )}

      {/* D-073: the fan above the switch width; D-081: the chosen small-screen layout at and below it (D-083: 860 px unless changed in the preferences). */}
      {isRandomRoute && cards.length > 0 && isSmallScreen && (
        <SmallScreenHand
          layout={handLayout}
          cards={cards}
          label={tGlossary("handOfTheDay")}
          onOpen={openCard}
          renderCard={(card, { onSelect, showActions }) => (
            <CardTile
              card={card}
              onSelect={onSelect}
              onAction={showActionNotice}
              isFavorite={favoriteIds.has(card.id)}
              isFavoritePending={favoriteActionDisabled}
              binderCopies={binder.copies.copiesByScryfallId.get(card.id) ?? []}
              showActions={showActions}
              {...binderCopyProps}
              {...deckActionProps}
            />
          )}
        />
      )}

      {isRandomRoute && cards.length > 0 && !isSmallScreen && (
        <ol className="hand" aria-label={tGlossary("handOfTheDay")}>
          {cards.map((card, index) => (
            <li
              key={card.id}
              className="hand__card"
              // Distance from the middle card (-3 … 3 for seven cards); the CSS turns it into the fan angle and arc.
              style={{ "--hand-offset": index - (cards.length - 1) / 2 } as CSSProperties}
            >
              <CardTile
                card={card}
                onSelect={openCard}
                onAction={showActionNotice}
                isFavorite={favoriteIds.has(card.id)}
                isFavoritePending={favoriteActionDisabled}
                binderCopies={binder.copies.copiesByScryfallId.get(card.id) ?? []}
                {...binderCopyProps}
                {...deckActionProps}
              />
            </li>
          ))}
        </ol>
      )}

      {!isRandomRoute && cards.length > 0 && (
        <>
          <CardFilters
            filters={filters}
            setFilters={setFilters}
            onReset={resetFilters}
            shown={rows.length}
            total={total}
            feature="search"
            layout="floating"
            cardPlaces={cardPlaces}
          />
          <div
            className={`card-grid card-browser__list${
              showsPrintings
                ? isPersonalSearch
                  ? " card-browser__list--collection"
                  : " card-browser__list--printings"
                : ""
            }`}
            aria-label={t("browser.results")}
          >
            {orderedCards.map((card) => {
              const tile = (
                <CardTile
                  key={card.id}
                  card={card}
                  onSelect={openCard}
                  onAction={showActionNotice}
                  isFavorite={favoriteIds.has(card.id)}
                  isFavoritePending={favoriteActionDisabled}
                  binderCopies={binder.copies.copiesByScryfallId.get(card.id) ?? []}
                  {...binderCopyProps}
                  {...deckActionProps}
                />
              );
              // D-082: printings get the print box; one card per name stays a bare tile.
              return showsPrintings ? (
                <PrintBox
                  key={card.id}
                  text={
                    <PrintInfo card={card} title={card.name}>
                      {isPersonalSearch && (
                        <p className="print-info__note">{placeText(card.id)}</p>
                      )}
                    </PrintInfo>
                  }
                >
                  {tile}
                </PrintBox>
              ) : (
                tile
              );
            })}
          </div>
          {rows.length === 0 && (
            <p className="page__message card-browser__message">{t("browser.noMatch")}</p>
          )}
          {cardSource.hasNextPage && (
            <div className="pagination">
              <button
                type="button"
                className="pagination__button"
                onClick={cardSource.fetchNextPage}
                disabled={cardSource.isFetchingNextPage}
              >
                {cardSource.isFetchingNextPage
                  ? t("browser.loadingMore")
                  : cardSource.error
                    ? t("browser.retryMore")
                    : t("browser.loadMore")}
              </button>
            </div>
          )}
        </>
      )}

      {cardId && (
        <CardDetailsOverlay
          key={cardId}
          cardId={cardId}
          fallbackCard={cards.find((card) => card.id === cardId)}
          onAction={showActionNotice}
          favoriteIds={favoriteIds}
          favoriteActionDisabled={favoriteActionDisabled}
          binderCopiesByScryfallId={binder.copies.copiesByScryfallId}
          {...binderCopyProps}
          {...deckActionProps}
          onOpenCard={openCardById}
          onClose={closeDetails}
        />
      )}
      {binder.cardToAdd && (
        <Suspense fallback={null}>
          <BinderCopyDialog
            card={binder.cardToAdd}
            binders={binder.binders}
            decks={decks.decks}
            onSave={binder.addCopy}
            onClose={binder.closeAdd}
            isSaving={binder.isPending}
          />
        </Suspense>
      )}
    </section>
  );
}
