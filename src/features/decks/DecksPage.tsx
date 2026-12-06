import { useTranslation } from "react-i18next";
import "../../locales/decks.ts";
import "../../locales/cards.ts";
import { useEffect, useMemo, useState } from "react";
import {
  parseAsString,
  parseAsStringLiteral,
  useQueryState,
} from "nuqs";
import CardDetailsOverlay from "../card-browser/CardDetailsOverlay.tsx";
import CardTile from "../card-browser/CardTile.tsx";
import PrintBox from "../card-browser/PrintBox.tsx";
import PrintInfo from "../card-browser/PrintInfo.tsx";
import type { CardAction, CardBrowserCard } from "../card-browser/types.ts";
import { isCardBrowserCard } from "../card-browser/types.ts";
import CardFilters from "../card-filters/CardFilters.tsx";
import { useCardsTable } from "../card-filters/useCardsTable.ts";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import useScryfallCardsForIds from "../../hooks/useScryfallCardsForIds.ts";
import useBinderManagement from "../binder/useBinderManagement.ts";
import AddBinderCopyDialog from "../binder/AddBinderCopyDialog.tsx";
import type { BinderCopy } from "../binder/useBinderCopies.ts";
import type { Deck, DeckCard } from "./useDeckManagement.ts";
import useDeckManagement from "./useDeckManagement.ts";
import { createDeckEntryActions } from "./deckEntryActions.ts";
import useFavoriteCardAction from "../favorites/useFavoriteCardAction.ts";
import SelectionBar from "../selection/SelectionBar.tsx";
import SelectionCheckbox from "../selection/SelectionCheckbox.tsx";
import { useNotify } from "../notifications/NotificationContext.ts";
import {
  DISPOSAL_STATUSES,
  countText,
  disposalLabel,
  errorText,
  runUndoable,
  type DisposalStatus,
} from "../selection/selectionActions.ts";
import { summarizeValue } from "../value/collectionValue.ts";
import ValueSummary from "../value/ValueSummary.tsx";
import "./DecksPage.css";

const DECK_VIEWS = ["all", "decks"] as const;
const RARITY_RANK: Record<string, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  mythic: 4,
};

function getDeckCover(
  entries: DeckCard[],
  cardsById: ReadonlyMap<string, CardBrowserCard>,
): DeckCard | undefined {
  return [...entries]
    .sort((left, right) => {
      const leftCard = cardsById.get(left.scryfall_id);
      const rightCard = cardsById.get(right.scryfall_id);
      const rarityDifference =
        (RARITY_RANK[rightCard?.rarity ?? ""] ?? 0) -
        (RARITY_RANK[leftCard?.rarity ?? ""] ?? 0);
      if (rarityDifference !== 0) return rarityDifference;
      const legendaryDifference =
        Number(Boolean(rightCard?.type_line?.includes("Legendary"))) -
        Number(Boolean(leftCard?.type_line?.includes("Legendary")));
      if (legendaryDifference !== 0) return legendaryDifference;
      return left.created_at.localeCompare(right.created_at);
    })
    .find((entry) => cardsById.has(entry.scryfall_id));
}

export default function DecksPage() {
  const { t } = useTranslation("decks");
  const { t: tCommon } = useTranslation();
  const { t: tGlossary } = useTranslation("glossary");
  const { t: tCards } = useTranslation("cards");
  const [view, setView] = useQueryState(
    "view",
    parseAsStringLiteral(DECK_VIEWS).withDefault("decks"),
  );
  const [selectedDeckId, setSelectedDeckId] = useQueryState("deck", parseAsString);
  const { user } = useAuth();
  const [cardId, setCardId] = useState<string | null>(null);
  const [newDeckName, setNewDeckName] = useState("");
  // Messages go to the app-wide notification stack (D-080).
  const notify = useNotify();
  // Selected deck entries (D-079). Unlike the Binder, every tile here is one
  // entry, so the selection holds entry ids.
  const [selectedEntryIds, setSelectedEntryIds] = useState<Set<string>>(() => new Set());
  const [removeDestination, setRemoveDestination] = useState("");
  const [disposeStatus, setDisposeStatus] = useState<DisposalStatus | "">("");
  const decks = useDeckManagement();
  const binder = useBinderManagement();
  const favorites = useFavoriteCardAction();
  const {
    favoriteIds,
    isLoading: favoritesLoading,
    error: favoritesError,
  } = favorites;

  const cardIds = useMemo(
    () =>
      [...new Set(decks.deckCards.map((entry) => entry.scryfall_id))].sort(),
    [decks.deckCards],
  );
  const cardsQuery = useScryfallCardsForIds(
    "decks-page",
    cardIds,
    Boolean(user) && !decks.isLoading,
    // A removal changes the id list; keep the grid on screen.
    { keepPrevious: true },
  );
  const invalidCardData =
    cardsQuery.data?.some((card) => !isCardBrowserCard(card)) ?? false;
  const cards = useMemo<CardBrowserCard[]>(
    () =>
      invalidCardData
        ? []
        : (cardsQuery.data ?? []).filter(isCardBrowserCard),
    [cardsQuery.data, invalidCardData],
  );
  const cardsById = useMemo(
    () => new Map(cards.map((card) => [card.id, card])),
    [cards],
  );
  // D-076: a deck's value under its cover. Its Binder entries count as owned
  // through the copy they point to (for the copy's finish); null while the
  // prices load.
  const copiesById = useMemo(
    () => new Map(binder.copies.copies.map((copy) => [copy.id, copy])),
    [binder.copies.copies],
  );
  const pricesReady =
    !binder.copies.isLoading && (cardIds.length === 0 || cardsQuery.data !== undefined);
  const valueOf = (entries: readonly DeckCard[]) => {
    if (!pricesReady) return null;
    const copies = entries.flatMap((entry) => {
      const copy =
        entry.kind === "binder" && entry.binder_card_id
          ? copiesById.get(entry.binder_card_id)
          : undefined;
      return copy ? [copy] : [];
    });
    return summarizeValue(copies, entries, cardsById);
  };

  useEffect(() => {
    if (
      !decks.isLoading &&
      !decks.error &&
      selectedDeckId &&
      !decks.decks.some((deck) => deck.id === selectedDeckId)
    ) {
      void setSelectedDeckId(null);
    }
  }, [decks.decks, decks.error, decks.isLoading, selectedDeckId, setSelectedDeckId]);

  const visibleEntries = useMemo(
    () =>
      selectedDeckId
        ? decks.deckCards.filter((entry) => entry.deck_id === selectedDeckId)
        : decks.deckCards,
    [decks.deckCards, selectedDeckId],
  );
  const entryById = useMemo(
    () => new Map(visibleEntries.map((entry) => [entry.id, entry])),
    [visibleEntries],
  );
  const tableCards = useMemo(
    () =>
      visibleEntries.flatMap((entry) => {
        const card = cardsById.get(entry.scryfall_id);
        return card ? [{ ...card, id: entry.id }] : [];
      }),
    [cardsById, visibleEntries],
  );
  const { table, filters, setFilters, resetFilters } = useCardsTable(tableCards);
  const rows = table.getRowModel().rows;
  const filteredEntries = rows.flatMap((row) => {
    const entry = entryById.get(row.original.id);
    const card = entry ? cardsById.get(entry.scryfall_id) : undefined;
    return entry && card ? [{ entry, card }] : [];
  });
  // With keepPrevious, the previous cards stay on screen while a changed list
  // loads; it only counts as loading when cards for this view are missing.
  const cardsLoading =
    cardsQuery.isLoading ||
    (cardsQuery.isPlaceholderData &&
      visibleEntries.some((entry) => !cardsById.has(entry.scryfall_id)));
  const cardsMissingFromScryfall = cardsQuery.isPlaceholderData
    ? 0
    : visibleEntries.length - tableCards.length;
  const deckNames = new Map(decks.decks.map((deck) => [deck.id, deck.name]));

  // The selection counts only entries that are still in this view.
  const selectionEntries = visibleEntries.filter((entry) => selectedEntryIds.has(entry.id));
  const ownedSelection = selectionEntries.filter(
    (entry) => entry.kind === "binder" && entry.binder_card_id,
  );
  const selectedCard = cardId ? cardsById.get(cardId) : undefined;

  function chooseDeck(deckId: string) {
    setSelectedEntryIds(new Set());
    void setSelectedDeckId(deckId);
    void setView("all");
  }

  async function createDeck() {
    const name = newDeckName.trim();
    if (!name) return;
    try {
      await decks.createDeck(name);
      setNewDeckName("");
      notify.info(t("notices.created", { name }));
    } catch (error) {
      notify.error(tCommon("errors.withMessage", { failure: t("notices.createFailed"), message: errorText(error) }));
    }
  }

  async function renameDeck(deck: Deck) {
    const name = window.prompt(t("notices.renamePrompt"), deck.name)?.trim();
    if (!name || name === deck.name) return;
    try {
      await decks.renameDeck({ id: deck.id, name });
      notify.info(t("notices.renamed", { name }));
    } catch (error) {
      notify.error(tCommon("errors.withMessage", { failure: t("notices.renameFailed"), message: errorText(error) }));
    }
  }

  async function deleteDeck(deck: Deck) {
    const count = decks.deckCards.filter(
      (entry) => entry.deck_id === deck.id,
    ).length;
    if (!window.confirm(t("notices.confirmDelete", { name: deck.name, count }))) {
      return;
    }
    try {
      await decks.deleteDeck(deck.id);
      if (selectedDeckId === deck.id) void setSelectedDeckId(null);
      notify.info(t("notices.deleted", { name: deck.name, count }));
    } catch (error) {
      notify.error(tCommon("errors.withMessage", { failure: t("notices.deleteFailed"), message: errorText(error) }));
    }
  }

  function toggleEntrySelection(id: string) {
    setSelectedEntryIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Where the selected entries are: one deck's name, or "decks".
  function fromText() {
    const deckIds = new Set(selectionEntries.map((entry) => entry.deck_id));
    const [only] = deckIds;
    return deckIds.size === 1
      ? (deckNames.get(only) ?? t("notices.theDeck"))
      : tGlossary("decks");
  }

  // D-079 bulk actions with an 8-second undo buffer (runUndoable).
  function removeSelectedEntries() {
    const ids = selectionEntries.map((entry) => entry.id);
    if (ids.length === 0) return;
    const owned = ownedSelection.length;
    if (owned > 0 && !removeDestination) return;
    const binderId = removeDestination && removeDestination !== "loose" ? removeDestination : null;
    const destination = binderId
      ? (binder.binders.find((target) => target.id === binderId)?.name ?? t("notices.theBinder"))
      : tGlossary("loose");
    const cardsText = countText(ids.length, "cards");
    const text =
      owned > 0
        ? t("notices.removedWithCopies", {
            cards: cardsText,
            from: fromText(),
            copies: countText(owned, "copies"),
            destination,
          })
        : t("notices.removed", { cards: cardsText, from: fromText() });
    setSelectedEntryIds(new Set());
    setRemoveDestination("");
    void runUndoable(notify, text, t("notices.removeFailed"), (undoWindow) =>
      decks.removeDeckEntries({ ids, binderId, undoWindow }),
    );
  }

  // Dispose applies to owned copies only; proxy and virtual entries are
  // left as they are, and the notice says how many were skipped.
  function disposeSelectedCopies() {
    const status = disposeStatus;
    const ids = ownedSelection.flatMap((entry) =>
      entry.binder_card_id ? [entry.binder_card_id] : [],
    );
    if (!status || ids.length === 0) return;
    const skipped = selectionEntries.length - ids.length;
    const disposed = { copies: countText(ids.length, "copies"), status: disposalLabel(status) };
    const text =
      skipped > 0
        ? t("notices.disposedSkipped", { ...disposed, skipped: t("count.otherCards", { count: skipped }) })
        : t("notices.disposed", disposed);
    setSelectedEntryIds(new Set());
    setDisposeStatus("");
    void runUndoable(notify, text, t("notices.disposeFailed"), (undoWindow) =>
      binder.copies.disposeCopies.mutateAsync({ ids, status, undoWindow }),
    );
  }

  function deleteSelectedEntries() {
    const ids = selectionEntries.map((entry) => entry.id);
    if (ids.length === 0) return;
    const owned = ownedSelection.length;
    const cardsText = countText(ids.length, "cards");
    const text =
      owned > 0
        ? t("notices.deletedWithOwned", {
            cards: cardsText,
            from: fromText(),
            owned: t("count.ownedCopies", { count: owned }),
          })
        : t("notices.deleted", { cards: cardsText, from: fromText() });
    setSelectedEntryIds(new Set());
    void runUndoable(notify, text, t("notices.deleteCardsFailed"), (undoWindow) =>
      decks.deleteDeckEntries({ ids, undoWindow }),
    );
  }

  function handleCardAction(action: CardAction, card: CardBrowserCard) {
    if (action !== "favorite" || !user) return;
    favorites.toggleCardFavorite(card, user.id, {
      onSuccess: (wasFavorite) =>
        notify.info(
          wasFavorite
            ? tCards("notices.removedFavorite", { name: card.name })
            : tCards("notices.addedFavorite", { name: card.name }),
        ),
      onError: (error) =>
        notify.error(tCards("notices.favoriteFailed", { name: card.name, message: error.message })),
    });
  }

  const binderActionDisabled =
    binder.bindersLoading ||
    binder.copies.isLoading ||
    decks.isLoading ||
    Boolean(binder.bindersError) ||
    Boolean(binder.copies.error) ||
    Boolean(decks.error) ||
    binder.isPending;
  const binderCardProps = {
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
  const deckCovers = new Map<string, DeckCard | undefined>();
  for (const deck of decks.decks) {
    deckCovers.set(
      deck.id,
      getDeckCover(
        decks.deckCards.filter((entry) => entry.deck_id === deck.id),
        cardsById,
      ),
    );
  }
  const isLoading = decks.isLoading || cardsLoading;

  return (
    <section className="page deck-page">
      <header className="page__heading">
        <h1 className="page__title">{tGlossary("decks")}</h1>
        <div className="deck-page__view-switch" role="group" aria-label={t("page.viewGroup")}>
          <button
            type="button"
            className="page__control page__button"
            aria-pressed={view === "all"}
            onClick={() => void setView("all")}
          >
            {t("page.allCards")}
          </button>
          <button
            type="button"
            className="page__control page__button"
            aria-pressed={view === "decks"}
            onClick={() => void setView("decks")}
          >
            {t("page.decks")}
          </button>
        </div>
      </header>

      {decks.error && (
        <p className="page__message page__message--error" role="alert">
          {t("page.decksFailed", { message: decks.error.message })}
        </p>
      )}
      {binder.copies.error && (
        <p className="page__message page__message--error" role="alert">
          {t("page.copiesFailed", { message: binder.copies.error.message })}
        </p>
      )}
      {binder.bindersError && (
        <p className="page__message page__message--error" role="alert">
          {t("page.bindersFailed", { message: binder.bindersError.message })}
        </p>
      )}
      {cardsQuery.error && (
        <p className="page__message page__message--error" role="alert">
          {t("page.printingsFailed", { message: cardsQuery.error.message })}
        </p>
      )}
      {invalidCardData && (
        <p className="page__message page__message--error" role="alert">
          {t("page.cardsInvalid")}
        </p>
      )}
      {binder.realtimeError && (
        <p className="page__message" role="alert">
          {t("page.binderDelayed", { message: binder.realtimeError.message })}
        </p>
      )}
      {favoritesError && (
        <p className="page__message page__message--error" role="alert">
          {t("page.favoritesFailed", { message: favoritesError.message })}
        </p>
      )}
      {cardsQuery.isLoading && (
        <p className="page__message" role="status">
          {t("page.loadingPrintings")}
        </p>
      )}

      {view === "decks" && (
        <section className="deck-page__decks" aria-label={t("page.yourDecks")}>
          <form
            className="deck-page__create"
            onSubmit={(event) => {
              event.preventDefault();
              void createDeck();
            }}
          >
            <label className="page__label">
              {t("page.newDeck")}
              <input
                className="page__control"
                value={newDeckName}
                onChange={(event) => setNewDeckName(event.currentTarget.value)}
                maxLength={100}
              />
            </label>
            <button type="submit" className="page__control page__button" disabled={!newDeckName.trim() || decks.isPending}>
              {t("page.create")}
            </button>
          </form>

          <div className="card-grid page__cover-grid">
            {decks.decks.map((deck) => {
              const entries = decks.deckCards.filter(
                (entry) => entry.deck_id === deck.id,
              );
              const cover = deckCovers.get(deck.id);
              const card = cover ? cardsById.get(cover.scryfall_id) : undefined;
              const countLabel = countText(entries.length, "cards");
              return (
                <PrintBox
                  key={deck.id}
                  text={
                    <>
                      <div className="deck-page__deck-meta">
                        <h2 className="deck-page__deck-name">{deck.name}</h2>
                        <span className="deck-page__count">{countLabel}</span>
                      </div>
                      <ValueSummary
                        compact
                        summary={valueOf(entries)}
                        label={tCommon("value.label", { name: deck.name })}
                      />
                    </>
                  }
                  footer={
                    <div className="page__card-actions">
                      <button
                        type="button"
                        className="page__control page__button page__card-action"
                        disabled={decks.isPending}
                        onClick={() => void renameDeck(deck)}
                      >
                        {t("page.rename")}
                      </button>
                      <button
                        type="button"
                        className="page__control page__button page__card-action"
                        disabled={decks.isPending}
                        onClick={() => void deleteDeck(deck)}
                      >
                        {tCommon("actions.delete")}
                      </button>
                    </div>
                  }
                >
                  {card && cover ? (
                    <CardTile
                      card={card}
                      deckEntryKind={cover.kind}
                      onSelect={() => chooseDeck(deck.id)}
                      selectLabel={t("page.open", { name: deck.name, count: countLabel })}
                      showActions={false}
                    />
                  ) : (
                    <button
                      type="button"
                      className="deck-page__cover"
                      onClick={() => chooseDeck(deck.id)}
                      aria-label={t("page.open", { name: deck.name, count: countLabel })}
                    >
                      {entries.length === 0 ? t("page.empty") : t("page.noCover")}
                    </button>
                  )}
                </PrintBox>
              );
            })}
          </div>
          {!decks.isLoading && !decks.error && decks.decks.length === 0 && (
            <p className="page__message">{t("page.noDecks")}</p>
          )}
        </section>
      )}

      {view === "all" && (
        <>
          <div className="page__toolbar">
            <label className="page__label">
              {t("page.show")}
              <select
                className="page__control"
                value={selectedDeckId ?? ""}
                onChange={(event) => {
                  setSelectedEntryIds(new Set());
                  void setSelectedDeckId(event.currentTarget.value || null);
                }}
              >
                <option value="">{t("page.allDecks")}</option>
                {decks.decks.map((deck) => (
                  <option key={deck.id} value={deck.id}>
                    {deck.name}
                  </option>
                ))}
              </select>
            </label>
            {selectedDeckId && (
              <button type="button" className="page__control page__button" onClick={() => void setView("decks")}>
                {t("page.back")}
              </button>
            )}
          </div>

          <SelectionBar
            count={selectionEntries.length}
            summary={
              ownedSelection.length > 0
                ? t("page.selection", {
                    cards: countText(selectionEntries.length, "cards"),
                    owned: t("count.ownedCopies", { count: ownedSelection.length }),
                  })
                : countText(selectionEntries.length, "cards")
            }
            shownCount={filteredEntries.length}
            onSelectAll={() =>
              setSelectedEntryIds(new Set(filteredEntries.map(({ entry }) => entry.id)))
            }
            onClear={() => setSelectedEntryIds(new Set())}
          >
            {ownedSelection.length > 0 && (
              <label className="page__label">
                {t("page.ownedGoTo")}
                <select
                  className="page__control"
                  value={removeDestination}
                  onChange={(event) => setRemoveDestination(event.currentTarget.value)}
                >
                  <option value="">{t("page.chooseDestination")}</option>
                  <option value="loose">{tGlossary("loose")}</option>
                  {binder.binders.map((target) => (
                    <option key={target.id} value={target.id}>
                      {target.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              className="page__control page__button"
              onClick={removeSelectedEntries}
              disabled={ownedSelection.length > 0 && !removeDestination}
            >
              {t("page.removeFromDeck")}
            </button>
            {ownedSelection.length > 0 && (
              <>
                <label className="page__label">
                  {t("page.disposeAs")}
                  <select
                    className="page__control"
                    value={disposeStatus}
                    onChange={(event) =>
                      setDisposeStatus(event.currentTarget.value as DisposalStatus | "")
                    }
                  >
                    <option value="">{t("page.chooseReason")}</option>
                    {DISPOSAL_STATUSES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {disposalLabel(option.value)}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="page__control page__button"
                  onClick={disposeSelectedCopies}
                  disabled={!disposeStatus}
                >
                  {t("page.dispose")}
                </button>
              </>
            )}
            <button
              type="button"
              className="page__control page__button"
              onClick={deleteSelectedEntries}
            >
              {tCommon("actions.delete")}
            </button>
          </SelectionBar>

          {tableCards.length > 0 && (
            <CardFilters
              filters={filters}
              setFilters={setFilters}
              onReset={resetFilters}
              shown={rows.length}
              total={tableCards.length}
              feature="search"
              layout="floating"
            />
          )}

          {isLoading ? (
            <p className="page__message" role="status">{t("page.loading")}</p>
          ) : filteredEntries.length > 0 ? (
            <div
              className={`card-grid deck-page__entries${selectedDeckId ? "" : " deck-page__entries--all"}`}
              aria-label={t("page.cards")}
            >
              {filteredEntries.map(({ entry, card }) => {
                const binderCopy =
                  entry.kind === "binder"
                    ? binder.copies.copiesByScryfallId
                        .get(card.id)
                        ?.find((copy) => copy.id === entry.binder_card_id)
                    : undefined;
                const kindLabel =
                  entry.kind === "binder"
                    ? binderCopy
                      ? t("page.ownedHere")
                      : t("page.ownedUnavailable")
                    : entry.kind === "proxy"
                      ? tGlossary("kind.proxy")
                      : tGlossary("kind.virtual");
                return (
                  <PrintBox
                    key={entry.id}
                    kind={
                      entry.kind === "proxy" || entry.kind === "virtual"
                        ? entry.kind
                        : "normal"
                    }
                    text={
                      <PrintInfo
                        card={card}
                        title={card.name}
                        titleAccessory={
                          <SelectionCheckbox
                            checked={selectedEntryIds.has(entry.id)}
                            onChange={() => toggleEntrySelection(entry.id)}
                            label={t("page.select")}
                            ariaLabel={t("page.selectEntry", {
                              name: card.name,
                              kind: kindLabel,
                              deck: deckNames.get(entry.deck_id) ?? t("page.itsDeck"),
                            })}
                            hideLabel
                          />
                        }
                      >
                        {/* All cards: which deck the entry is in. */}
                        {!selectedDeckId && (
                          <p className="print-info__note">
                            {deckNames.get(entry.deck_id) ?? t("page.itsDeck")}
                          </p>
                        )}
                      </PrintInfo>
                    }
                  >
                    <CardTile
                      card={card}
                      deckEntryKind={entry.kind}
                      onSelect={() => setCardId(card.id)}
                      onAction={handleCardAction}
                      isFavorite={favoriteIds.has(card.id)}
                      isFavoritePending={
                        favoritesLoading ||
                        Boolean(favoritesError) ||
                        favorites.isPending
                      }
                      binderCopies={binder.copies.copiesByScryfallId.get(card.id) ?? []}
                      {...binderCardProps}
                      {...deckActionProps}
                    />
                  </PrintBox>
                );
              })}
            </div>
          ) : (
            !isLoading &&
            !decks.error &&
            !cardsQuery.error &&
            !invalidCardData && (
              <p className="page__message">
                {visibleEntries.length > 0
                  ? t("page.noPrintings")
                  : selectedDeckId
                    ? t("page.deckEmpty")
                    : t("page.allEmpty")}
              </p>
            )
          )}
          {rows.length === 0 && tableCards.length > 0 && (
            <p className="page__message">{t("page.noMatch")}</p>
          )}
          {!cardsQuery.isLoading &&
            !cardsQuery.error &&
            !invalidCardData &&
            cardsMissingFromScryfall > 0 && (
            <p className="page__message">
              {t("page.skipped", { count: cardsMissingFromScryfall })}
            </p>
            )}
        </>
      )}


      {/* Any card id can be shown: a card outside this page (e.g. a meld
          partner) has no fallbackCard, so the overlay fetches it. */}
      {cardId && (
        <CardDetailsOverlay
          key={cardId}
          cardId={cardId}
          fallbackCard={selectedCard}
          onAction={handleCardAction}
          favoriteIds={favoriteIds}
          favoriteActionDisabled={
            favoritesLoading ||
            Boolean(favoritesError) ||
            favorites.isPending
          }
          binderCopiesByScryfallId={binder.copies.copiesByScryfallId}
          {...binderCardProps}
          {...deckActionProps}
          onOpenCard={setCardId}
          onClose={() => setCardId(null)}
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
