import { useTranslation } from "react-i18next";
import "../../locales/cards.ts";
import { lazy, Suspense, useRef, useState } from "react";
import BinderIcon from "../../assets/icons/navigation/BinderIcon.tsx";
import DecksIcon from "../../assets/icons/navigation/DecksIcon.tsx";
import FavoritesIcon from "../../assets/icons/navigation/FavoritesIcon.tsx";
import IconTurnAround from "../../assets/icons/IconTurnAround.tsx";
import type { BinderCopy } from "../binder/useBinderCopies.ts";
import type { Binder } from "../binder/useBinders.ts";
import type { CopyFormValues } from "../binder/BinderCopyForm.tsx";
import type { DeckActions, DeckCard } from "../decks/useDeckManagement.ts";
import type { DeckEntryActions } from "../decks/deckEntryActions.ts";
import type { CardAction, CardBrowserCard } from "./types.ts";
import "./CardTile.css";

type CardTileProps = {
  card: CardBrowserCard;
  onSelect?: (card: CardBrowserCard) => void;
  selectLabel?: string;
  onAction?: (action: CardAction, card: CardBrowserCard) => void;
  isFavorite?: boolean;
  isFavoritePending?: boolean;
  binderCopies?: BinderCopy[];
  binders?: Binder[];
  isBinderPending?: boolean;
  canManageBinder?: boolean;
  onAddBinderCopy?: (card: CardBrowserCard) => void;
  onUpdateBinderCopy?: (
    copy: BinderCopy,
    values: CopyFormValues,
  ) => Promise<boolean>;
  onDisposeBinderCopy?: (
    copy: BinderCopy,
    status: "sold" | "lost" | "given_away",
  ) => void;
  onRestoreBinderCopy?: (copy: BinderCopy) => void;
  onDeleteBinderCopy?: (copy: BinderCopy) => void;
  deckActions?: DeckActions;
  /** D-079 take-out actions shown in the deck popover. */
  deckEntryActions?: DeckEntryActions;
  canManageDeck?: boolean;
  /** Added to the image button's accessible name; the print box frame shows it (D-082). */
  deckEntryKind?: DeckCard["kind"];
  showActions?: boolean;
};

// Keep hover-to-flip available for future reconsideration; the flip button is click-only for now.
const ENABLE_CARD_ACTION_HOVER = false;

// D-097: the popover itself (Radix Popover with its positioning) loads when
// a tile with a popover renders, so only signed-in users download it; until
// then the button shows alone.
const CardPopover = lazy(() => import("./CardPopover.tsx"));

// D-097: the popovers' contents (with the form kit, TanStack Form and their
// strings) load when a popover first opens, or when the pointer or focus
// reaches its button, so Home starts without them.
const loadBinderPopover = () => import("../binder/BinderCopiesPopover.tsx");
const loadDeckPopover = () => import("../decks/DeckCardPopover.tsx");
const BinderCopiesPopover = lazy(loadBinderPopover);
const DeckCardPopover = lazy(loadDeckPopover);

/** Starts loading a popover's code; a failure is retried when it opens. */
function preload(load: () => Promise<unknown>) {
  load().catch(() => undefined);
}

// `label` is a key in the cards namespace (D-075).
const CARD_ACTIONS = [
  { action: "favorite", label: "actions.favorites", Icon: FavoritesIcon },
  { action: "binder", label: "actions.binder", Icon: BinderIcon },
  { action: "deck", label: "actions.decks", Icon: DecksIcon },
] as const;

export default function CardTile({
  card,
  onSelect,
  selectLabel,
  onAction,
  isFavorite = false,
  isFavoritePending = false,
  binderCopies = [],
  binders = [],
  isBinderPending = false,
  canManageBinder = true,
  onAddBinderCopy,
  onUpdateBinderCopy,
  onDisposeBinderCopy,
  onRestoreBinderCopy,
  onDeleteBinderCopy,
  deckActions,
  deckEntryActions,
  canManageDeck = true,
  deckEntryKind,
  showActions = true,
}: CardTileProps) {
  const { t } = useTranslation("cards");
  const { t: tGlossary } = useTranslation("glossary");
  const [showBack, setShowBack] = useState(false);
  // D-096: the Binder copies and deck popovers (CardPopover, Radix). Two
  // states: opening one lets the other close itself as an outside click.
  const [isBinderPopoverOpen, setIsBinderPopoverOpen] = useState(false);
  const [isDeckPopoverOpen, setIsDeckPopoverOpen] = useState(false);
  const mouseIsHoveringFlip = useRef(false);
  const faces = card.card_faces ?? [];
  const canFlip =
    ["transform", "modal_dfc", "reversible_card", "double_faced_token"].includes(
      card.layout,
    ) &&
    faces.length > 1 &&
    Boolean(faces[0].image_uris?.normal && faces[1].image_uris?.normal);
  const activeFace = canFlip ? faces[showBack ? 1 : 0] : undefined;
  const image =
    activeFace?.image_uris?.normal ??
    card.image_uris?.normal ??
    faces[0]?.image_uris?.normal;
  const imageAlt = activeFace?.name ?? card.name;
  const entryKindLabel =
    deckEntryKind === "binder"
      ? t("tile.binderCopy")
      : deckEntryKind === "proxy"
        ? tGlossary("kind.proxy")
        : deckEntryKind === "virtual"
          ? tGlossary("kind.virtual")
          : null;

  return (
    <article
      className="browser-card"
    >
      <button
        type="button"
        className="browser-card__media"
        onClick={() => onSelect?.(card)}
        aria-label={`${selectLabel ?? t("tile.viewDetails", { name: card.name })}${
          entryKindLabel ? `, ${entryKindLabel}` : ""
        }`}
      >
        {image ? (
          <img className="browser-card__image" src={image} alt={imageAlt} loading="lazy" />
        ) : (
          <span className="browser-card__placeholder" role="img" aria-label={card.name}>
            {t("tile.imageUnavailable")}
          </span>
        )}
      </button>

      {showActions && (
        <div className="browser-card__actions" aria-label={t("actions.group", { name: card.name })}>
          {CARD_ACTIONS.map(({ action, label, Icon }) => {
            const isFavoriteAction = action === "favorite";
            const isBinderAction = action === "binder";
            const isDeckAction = action === "deck";
            const isActionPending =
              (isFavoriteAction && isFavoritePending) ||
              (isBinderAction && isBinderPending) ||
              (isDeckAction && Boolean(deckActions?.isPending));
            const ownedBinderCount = binderCopies.filter(
              (copy) => copy.status === "owned",
            ).length;
            const hasBinderHistory = binderCopies.some(
              (copy) => copy.status !== "owned",
            );
            const deckEntryCount =
              deckActions?.deckCards.filter(
                (entry) => entry.scryfall_id === card.id,
              ).length ?? 0;
            const favoriteLabel = isFavorite
              ? t("actions.removeFromFavorites")
              : t("actions.addToFavorites");
            const binderLabel = [
              ownedBinderCount
                ? t("actions.binderCopies", { count: ownedBinderCount })
                : t("actions.addToBinder"),
              hasBinderHistory ? t("actions.historyAvailable") : null,
            ]
              .filter(Boolean)
              .join(", ");
            const deckLabel = deckEntryCount
              ? t("actions.deckEntries", { count: deckEntryCount })
              : t("actions.addToDeck");
            const actionLabel = isFavoriteAction
              ? favoriteLabel
              : isBinderAction
                ? binderLabel
                : isDeckAction
                  ? deckLabel
                  : label;
            const hasPopover =
              (isBinderAction && canManageBinder) ||
              (isDeckAction && canManageDeck && Boolean(deckActions));
            const popoverLoader = !hasPopover
              ? undefined
              : isBinderAction
                ? loadBinderPopover
                : loadDeckPopover;
            const popoverFallback = (
              <p className="binder-copy-popover__empty" role="status">
                {t("tile.loadingPopover")}
              </p>
            );
            const button = (
              <button
                type="button"
                className={`browser-card__action${isFavoriteAction && isFavorite ? " browser-card__action--favorite-active" : ""}${isBinderAction && ownedBinderCount > 0 ? " browser-card__action--binder-active" : ""}${isBinderAction && hasBinderHistory ? " browser-card__action--binder-history" : ""}${isDeckAction && deckEntryCount > 0 ? " browser-card__action--deck-active" : ""}`}
                aria-label={
                  isFavoriteAction
                    ? t("actions.forCard", { label: favoriteLabel, name: card.name })
                    : isBinderAction
                      ? t("actions.forCard", {
                          label: canManageBinder ? binderLabel : t("actions.signInBinder"),
                          name: card.name,
                        })
                      : isDeckAction
                        ? t("actions.forCard", {
                            label: canManageDeck ? deckLabel : t("actions.signInDecks"),
                            name: card.name,
                          })
                        : t("actions.actionFor", { label: t(label), name: card.name })
                }
                aria-pressed={
                  isFavoriteAction
                    ? isFavorite
                    : isBinderAction
                      ? ownedBinderCount > 0
                      : isDeckAction
                        ? deckEntryCount > 0
                        : undefined
                }
                title={
                  isFavoritePending && isFavoriteAction
                    ? t("actions.updating", { label: actionLabel })
                    : actionLabel
                }
                disabled={isActionPending}
                aria-busy={isActionPending || undefined}
                // A popover button opens its popover: also while the popover
                // code still loads (D-097), then Popover.Trigger toggles it
                // after this. The others, and these when signed out, call onAction.
                onClick={() => {
                  if (!hasPopover) onAction?.(action, card);
                  else if (isBinderAction) setIsBinderPopoverOpen(true);
                  else setIsDeckPopoverOpen(true);
                }}
                onPointerEnter={popoverLoader ? () => preload(popoverLoader) : undefined}
                onFocus={popoverLoader ? () => preload(popoverLoader) : undefined}
              >
                <Icon />
                {isBinderAction && ownedBinderCount > 0 && (
                  <span className="browser-card__binder-count" aria-hidden="true">
                    {ownedBinderCount}
                  </span>
                )}
                {isDeckAction && deckEntryCount > 0 && (
                  <span className="browser-card__deck-count" aria-hidden="true">
                    {deckEntryCount}
                  </span>
                )}
              </button>
            );
            return (
              <span key={action} className="browser-card__action-wrap">
                {isBinderAction && hasPopover ? (
                  <Suspense fallback={button}>
                    <CardPopover open={isBinderPopoverOpen} onOpenChange={setIsBinderPopoverOpen} trigger={button}>
                      <Suspense fallback={popoverFallback}>
                        <BinderCopiesPopover
                          card={card}
                          copies={binderCopies}
                          binders={binders}
                          deckCards={deckActions?.deckCards ?? []}
                          decks={deckActions?.decks ?? []}
                          isBusy={isBinderPending}
                          onAdd={() => onAddBinderCopy?.(card)}
                          onUpdate={(copy, values) =>
                            onUpdateBinderCopy?.(copy, values) ?? Promise.resolve(false)
                          }
                          onDispose={(copy, status) => onDisposeBinderCopy?.(copy, status)}
                          onRestore={(copy) => onRestoreBinderCopy?.(copy)}
                          onDelete={(copy) => onDeleteBinderCopy?.(copy)}
                          onClose={() => setIsBinderPopoverOpen(false)}
                        />
                      </Suspense>
                    </CardPopover>
                  </Suspense>
                ) : isDeckAction && hasPopover && deckActions ? (
                  <Suspense fallback={button}>
                    <CardPopover open={isDeckPopoverOpen} onOpenChange={setIsDeckPopoverOpen} trigger={button}>
                      <Suspense fallback={popoverFallback}>
                        <DeckCardPopover
                          card={card}
                          copies={binderCopies}
                          actions={deckActions}
                          entryActions={deckEntryActions}
                          onClose={() => setIsDeckPopoverOpen(false)}
                        />
                      </Suspense>
                    </CardPopover>
                  </Suspense>
                ) : (
                  button
                )}
              </span>
            );
          })}
          {canFlip && (
            <button
              type="button"
              className="browser-card__action browser-card__action--flip"
              aria-label={t("tile.show", { name: showBack ? faces[0].name : faces[1].name })}
              aria-pressed={showBack}
              title={t("tile.flip")}
              onPointerEnter={(event) => {
                // Hover-to-flip is disabled so desktop and touch both use click.
                if (!ENABLE_CARD_ACTION_HOVER) return;
                if (event.pointerType !== "mouse") return;
                mouseIsHoveringFlip.current = true;
                setShowBack(true);
              }}
              onPointerLeave={(event) => {
                // Retain the previous hover reset path while hover-to-flip is disabled.
                if (!ENABLE_CARD_ACTION_HOVER) return;
                if (event.pointerType !== "mouse") return;
                mouseIsHoveringFlip.current = false;
                setShowBack(false);
              }}
              onClick={() => {
                if (!mouseIsHoveringFlip.current) {
                  setShowBack((current) => !current);
                }
              }}
            >
              <IconTurnAround />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
