import i18n from "i18next";
import "../../locales/decks.ts";
import type { Binder } from "../binder/useBinders.ts";
import type { NotifyApi } from "../notifications/NotificationContext.ts";
import type { UndoWindow } from "../undoWindow.ts";
import {
  disposalLabel,
  runUndoable,
  type DisposalStatus,
} from "../selection/selectionActions.ts";
import type { DeckActions, DeckCard } from "./useDeckManagement.ts";

/**
 * The D-079 take-out actions for one deck entry, used by the deck popover.
 * They are the bulk actions of the Decks selection bar with one id, and
 * show the same 8-second Undo in the page notice.
 */
export type DeckEntryActions = {
  /** Folders an owned copy can go back to (besides Loose). */
  binders: Binder[];
  /** Removes the entry; an owned copy goes to `binderId` (null = Loose). */
  remove: (entry: DeckCard, cardName: string, binderId: string | null) => void;
  /** Disposes the entry's owned copy; the entry stays as a virtual card. */
  dispose: (entry: DeckCard, cardName: string, status: DisposalStatus) => void;
  /** Deletes the entry and, for an owned entry, its copy. */
  delete: (entry: DeckCard, cardName: string) => void;
};

type Options = {
  decks: DeckActions;
  binders: Binder[];
  disposeCopies: (input: {
    ids: string[];
    status: DisposalStatus;
    undoWindow?: UndoWindow;
  }) => Promise<unknown>;
  notify: Pick<NotifyApi, "undoable" | "error">;
};

export function createDeckEntryActions({
  decks,
  binders,
  disposeCopies,
  notify,
}: Options): DeckEntryActions {
  const deckName = (entry: DeckCard) =>
    decks.decks.find((deck) => deck.id === entry.deck_id)?.name ?? i18n.t("decks:notices.theDeck");

  return {
    binders,
    remove(entry, cardName, binderId) {
      const owned = entry.kind === "binder" && entry.binder_card_id;
      const destination = binderId
        ? (binders.find((binder) => binder.id === binderId)?.name ?? i18n.t("decks:notices.theBinder"))
        : i18n.t("glossary:loose");
      void runUndoable(
        notify,
        owned
          ? i18n.t("decks:notices.oneRemovedCopy", { name: cardName, deck: deckName(entry), destination })
          : i18n.t("decks:notices.oneRemoved", { name: cardName, deck: deckName(entry) }),
        i18n.t("decks:notices.oneRemoveFailed"),
        (undoWindow) => decks.removeDeckEntries({ ids: [entry.id], binderId, undoWindow }),
      );
    },
    dispose(entry, cardName, status) {
      if (entry.kind !== "binder" || !entry.binder_card_id) return;
      const copyId = entry.binder_card_id;
      void runUndoable(
        notify,
        i18n.t("decks:notices.oneDisposed", {
          name: cardName,
          status: disposalLabel(status),
          deck: deckName(entry),
        }),
        i18n.t("decks:notices.oneDisposeFailed"),
        (undoWindow) => disposeCopies({ ids: [copyId], status, undoWindow }),
      );
    },
    delete(entry, cardName) {
      const owned = entry.kind === "binder" && entry.binder_card_id;
      void runUndoable(
        notify,
        owned
          ? i18n.t("decks:notices.oneDeletedOwned", { name: cardName, deck: deckName(entry) })
          : i18n.t("decks:notices.oneDeleted", { name: cardName, deck: deckName(entry) }),
        i18n.t("decks:notices.oneDeleteFailed"),
        (undoWindow) => decks.deleteDeckEntries({ ids: [entry.id], undoWindow }),
      );
    },
  };
}
