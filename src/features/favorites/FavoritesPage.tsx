import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import CardFilters from "../card-filters/CardFilters.tsx";
import { useCardsTable } from "../card-filters/useCardsTable.ts";
import CardTile from "../card-browser/CardTile.tsx";
import PrintBox from "../card-browser/PrintBox.tsx";
import PrintInfo from "../card-browser/PrintInfo.tsx";
import CardDetailsOverlay from "../card-browser/CardDetailsOverlay.tsx";
import type { CardAction, CardBrowserCard } from "../card-browser/types.ts";
import { isCardBrowserCard } from "../card-browser/types.ts";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import { useFavoriteIds, useToggleFavorite } from "./useFavorites.ts";
import useFavoriteCards from "./useFavoriteCards.ts";
import useBinderManagement from "../binder/useBinderManagement.ts";
import AddBinderCopyDialog from "../binder/AddBinderCopyDialog.tsx";
import type { BinderCopy } from "../binder/useBinderCopies.ts";
import useDeckManagement from "../decks/useDeckManagement.ts";
import { useNotify } from "../notifications/NotificationContext.ts";
import { createDeckEntryActions } from "../decks/deckEntryActions.ts";
import { useTranslation } from "react-i18next";
import "../../locales/cards.ts";
import "./FavoritesPage.css";

// The action names in the cards namespace (D-075).
const ACTION_KEYS = {
  favorite: "actions.favorites",
  binder: "actions.binder",
  deck: "actions.decks",
} as const satisfies Record<CardAction, string>;

export default function FavoritesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { t } = useTranslation("cards");
  const favoriteSource = useFavoriteCards();
  const {
    favoriteIds,
    isLoading: areFavoriteIdsLoading,
    error: favoriteIdsError,
    realtimeError: favoritesRealtimeError,
  } = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();
  // Messages go to the app-wide notification stack (D-080).
  const notify = useNotify();
  const binder = useBinderManagement();
  const decks = useDeckManagement();
  // D-079 take-out actions in the deck popover, with Undo in this notice.
  const deckEntryActions = createDeckEntryActions({
    decks,
    binders: binder.binders,
    disposeCopies: binder.copies.disposeCopies.mutateAsync,
    notify,
  });
  const cardId = searchParams.get("card");
  const invalidCardData = favoriteSource.cards.some(
    (card) => !isCardBrowserCard(card),
  );
  const cards = useMemo<CardBrowserCard[]>(
    () =>
      invalidCardData
        ? []
        : favoriteSource.cards.filter(isCardBrowserCard),
    [favoriteSource.cards, invalidCardData],
  );
  const { table, filters, setFilters, resetFilters } = useCardsTable(cards);
  const rows = table.getRowModel().rows;
  const cardsById = useMemo(
    () => new Map(cards.map((card) => [card.id, card])),
    [cards],
  );
  const filteredCards = rows.map((row) => {
    const card = cardsById.get(row.original.id);
    if (!card) {
      throw new Error(`Filtered favorite ${row.original.id} was not in the loaded results.`);
    }
    return card;
  });
  const favoriteActionDisabled =
    areFavoriteIdsLoading ||
    Boolean(favoriteIdsError) ||
    toggleFavorite.isPending;
  const binderActionDisabled =
    binder.bindersLoading ||
    binder.copies.isLoading ||
    decks.isLoading ||
    Boolean(binder.bindersError) ||
    Boolean(binder.copies.error) ||
    Boolean(decks.error) ||
    binder.isPending;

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

  function handleAction(action: CardAction, card: CardBrowserCard) {
    if (action === "deck") {
      if (!user) notify.info(t("notices.signInDecks"));
      return;
    }

    if (action !== "favorite") {
      notify.info(t("notices.underConstruction", { label: t(ACTION_KEYS[action]), name: card.name }));
      return;
    }

    if (!user) {
      notify.info(t("favorites.signInFavorites"));
      return;
    }

    const wasFavorite = favoriteIds.has(card.id);
    toggleFavorite.mutate(
      { userId: user.id, scryfallId: card.id, isFavorite: wasFavorite },
      {
        onSuccess: () =>
          notify.info(
            wasFavorite
              ? t("notices.removedFavorite", { name: card.name })
              : t("notices.addedFavorite", { name: card.name }),
          ),
        onError: (error) =>
          notify.error(t("notices.favoriteFailed", { name: card.name, message: error.message })),
      },
    );
  }

  return (
    <section className="page favorites-page">
      <header className="favorites-page__heading">
        {/*<h1 className="page__title favorites-page__title">Favorites</h1>*/}
      </header>

      {favoriteSource.isLoading && (
        <p className="page__message favorites-page__message" role="status">
          {t("favorites.loading")}
        </p>
      )}

      {favoriteSource.error && (
        <p className="page__message page__message--error favorites-page__message" role="alert">
          {t("favorites.failed", { message: favoriteSource.error.message })}
        </p>
      )}

      {favoriteIdsError && (
        <p className="page__message page__message--error favorites-page__message" role="alert">
          {t("favorites.statusFailed", { message: favoriteIdsError.message })}
        </p>
      )}
      {favoritesRealtimeError && (
        <p className="page__message page__message--error favorites-page__message" role="alert">
          {t("browser.favoritesDelayed", { message: favoritesRealtimeError.message })}
        </p>
      )}
      {binder.realtimeError && (
        <p className="page__message page__message--error favorites-page__message" role="alert">
          {t("favorites.updatesDelayed", { message: binder.realtimeError.message })}
        </p>
      )}
      {binder.copies.error && (
        <p className="page__message page__message--error favorites-page__message" role="alert">
          {t("browser.binderCopiesFailed", { message: binder.copies.error.message })}
        </p>
      )}
      {binder.bindersError && (
        <p className="page__message page__message--error favorites-page__message" role="alert">
          {t("browser.bindersFailed", { message: binder.bindersError.message })}
        </p>
      )}
      {decks.error && (
        <p className="page__message page__message--error favorites-page__message" role="alert">
          {t("browser.decksFailed", { message: decks.error.message })}
        </p>
      )}

      {invalidCardData && (
        <p className="page__message page__message--error favorites-page__message" role="alert">
          {t("browser.cardsInvalid")}
        </p>
      )}

      {!favoriteSource.isLoading &&
        !favoriteSource.error &&
        !invalidCardData &&
        cards.length === 0 && (
          <p className="page__message favorites-page__message">
            {t("favorites.none")}
          </p>
        )}

      {cards.length > 0 && (
        <>
          <CardFilters
            filters={filters}
            setFilters={setFilters}
            onReset={resetFilters}
            shown={rows.length}
            total={cards.length}
            feature="search"
            layout="floating"
          />
          <div className="card-grid favorites-page__list" aria-label={t("favorites.list")}>
            {filteredCards.map((card) => (
              <PrintBox key={card.id} text={<PrintInfo card={card} title={card.name} />}>
                <CardTile
                  card={card}
                  onSelect={openCard}
                  onAction={handleAction}
                  isFavorite={favoriteIds.has(card.id)}
                  isFavoritePending={favoriteActionDisabled}
                  binderCopies={binder.copies.copiesByScryfallId.get(card.id) ?? []}
                  binders={binder.binders}
                  isBinderPending={binderActionDisabled}
                  canManageBinder={Boolean(user)}
                  onAddBinderCopy={binder.requestAdd}
                  onUpdateBinderCopy={(copy: BinderCopy, values) =>
                    binder.updateCopy(copy, values)
                  }
                  onDisposeBinderCopy={(copy: BinderCopy, status) =>
                    binder.disposeCopy(copy.id, status)
                  }
                  onRestoreBinderCopy={(copy: BinderCopy) =>
                    binder.restoreCopy(copy.id)
                  }
                  onDeleteBinderCopy={(copy: BinderCopy) =>
                    binder.deleteCopy(copy.id)
                  }
                  deckActions={decks}
                  deckEntryActions={deckEntryActions}
                  canManageDeck={Boolean(user)}
                />
              </PrintBox>
            ))}
          </div>
          {rows.length === 0 && (
            <p className="page__message favorites-page__message">
              {t("favorites.noMatch")}
            </p>
          )}
        </>
      )}

      {(favoriteSource.hasNextPage || favoriteSource.error) && (
        <div className="pagination">
          <button
            type="button"
            className="pagination__button"
            onClick={favoriteSource.error ? favoriteSource.retry : favoriteSource.fetchNextPage}
            disabled={favoriteSource.isFetchingNextPage}
          >
            {favoriteSource.isFetchingNextPage
              ? t("favorites.loadingMore")
              : favoriteSource.error
                ? t("favorites.retry")
                : t("favorites.loadMore")}
          </button>
        </div>
      )}


      {cardId && (
        <CardDetailsOverlay
          key={cardId}
          cardId={cardId}
          fallbackCard={cards.find((card) => card.id === cardId)}
          onAction={handleAction}
          favoriteIds={favoriteIds}
          favoriteActionDisabled={favoriteActionDisabled}
          binderCopiesByScryfallId={binder.copies.copiesByScryfallId}
          binders={binder.binders}
          isBinderPending={binderActionDisabled}
          canManageBinder={Boolean(user)}
          onAddBinderCopy={binder.requestAdd}
          onUpdateBinderCopy={(copy: BinderCopy, values) =>
            binder.updateCopy(copy, values)
          }
          onDisposeBinderCopy={(copy: BinderCopy, status) =>
            binder.disposeCopy(copy.id, status)
          }
          onRestoreBinderCopy={(copy: BinderCopy) => binder.restoreCopy(copy.id)}
          onDeleteBinderCopy={(copy: BinderCopy) => binder.deleteCopy(copy.id)}
          deckActions={decks}
                deckEntryActions={deckEntryActions}
          canManageDeck={Boolean(user)}
          onOpenCard={openCardById}
          onClose={closeDetails}
        />
      )}
      {binder.cardToAdd && (
        <AddBinderCopyDialog
          card={binder.cardToAdd}
          binders={binder.binders}
          decks={decks.decks}
          onSave={binder.addCopy}
          onClose={binder.closeAdd}
          isSaving={binder.isPending}
        />
      )}
    </section>
  );
}
