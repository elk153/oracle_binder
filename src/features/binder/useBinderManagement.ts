import i18n from "i18next";
import "../../locales/binder.ts";
import { useState } from "react";
import type { CardBrowserCard } from "../card-browser/types.ts";
import type { CopyFormValues } from "./BinderCopyForm.tsx";
import useBinderCopies, { type BinderCopy } from "./useBinderCopies.ts";
import useBinders from "./useBinders.ts";
import { useNotify } from "../notifications/NotificationContext.ts";
import {
  countText,
  disposalLabel,
  errorText,
  runUndoable,
} from "../selection/selectionActions.ts";

function isDisposalStatus(
  status: string,
): status is "sold" | "lost" | "given_away" {
  return status === "sold" || status === "lost" || status === "given_away";
}

function confirmDeckConversion(action: string): boolean {
  return window.confirm(i18n.t("binder:notices.confirmDeck", { action }));
}

/** "<failure>: <message>" in the current language. */
function failureText(failure: string, error: unknown): string {
  return i18n.t("errors.withMessage", { failure, message: errorText(error) });
}

// Messages go to the app-wide notification stack (D-080): confirmations as
// info, failures as errors that stay until dismissed.
export default function useBinderManagement() {
  const notify = useNotify();
  const [cardToAdd, setCardToAdd] = useState<CardBrowserCard | null>(null);
  const copies = useBinderCopies();
  const bindersQuery = useBinders();

  function requestAdd(card: CardBrowserCard) {
    setCardToAdd(card);
  }

  async function addCopy(values: CopyFormValues) {
    if (!cardToAdd) return;
    const card = cardToAdd;
    // Optimistic (D-071): the new copy gets its id here, shows up at once,
    // and the dialog closes without waiting for the server. A failure takes
    // the copy away again and explains why in the notice.
    setCardToAdd(null);
    try {
      const { deck_id: deckId, ...copyValues } = values;
      const copy = {
        ...copyValues,
        id: crypto.randomUUID(),
        binder_id: deckId ? null : copyValues.binder_id ?? null,
        status: values.status ?? "owned",
        scryfall_id: card.id,
        rarity: card.rarity,
      };
      if (deckId) {
        await copies.addCopyToDeck.mutateAsync({ copy, deckId });
        notify.info(i18n.t("binder:notices.addedToDeck", { name: card.name }));
      } else {
        await copies.addCopy.mutateAsync(copy);
        notify.info(i18n.t("binder:notices.addedToBinder", { name: card.name }));
      }
    } catch (error) {
      notify.error(failureText(i18n.t("binder:notices.addFailed", { name: card.name }), error));
    }
  }

  async function updateCopy(copy: BinderCopy, values: CopyFormValues) {
    try {
      const { deck_id: deckId, ...copyValues } = values;
      const nextStatus = values.status ?? copy.status;
      if (copy.status === "owned" && nextStatus !== "owned") {
        if (!isDisposalStatus(nextStatus)) {
          throw new Error(i18n.t("binder:notices.invalidStatus"));
        }
        if (!confirmDeckConversion(i18n.t("binder:notices.markAs", { status: disposalLabel(nextStatus) }))) {
          return false;
        }
        const disposalChanges = { ...copyValues };
        delete disposalChanges.status;
        await copies.removeOrDisposeCopy.mutateAsync({
          id: copy.id,
          status: nextStatus,
          changes: disposalChanges,
        });
        notify.info(i18n.t("binder:notices.copyUpdated"));
        return true;
      }

      const changes = {
        ...copyValues,
        disposal_price:
          nextStatus === "owned"
            ? null
            : copy.disposal_price,
        disposed_at:
          nextStatus === "owned"
            ? null
            : copy.disposed_at ?? new Date().toISOString(),
      };
      if ("binder_id" in values) {
        const { binder_id: binderId, ...locationChanges } = changes;
        await copies.moveCopyToLocation.mutateAsync({
          id: copy.id,
          binderId: binderId ?? null,
          deckId: deckId ?? null,
          changes: locationChanges,
        });
      } else {
        await copies.updateCopy.mutateAsync({ id: copy.id, changes });
      }
      notify.info(i18n.t("binder:notices.copyUpdated"));
      return true;
    } catch (error) {
      notify.error(failureText(i18n.t("binder:notices.updateFailed"), error));
      return false;
    }
  }

  // D-079: one copy from the Binder popover goes through the same bulk
  // functions as the selection bar, with the 8-second Undo instead of a
  // confirm dialog. A deck entry using the copy turns virtual (D-034).
  function disposeCopy(copyId: string, status: "sold" | "lost" | "given_away") {
    void runUndoable(
      notify,
      i18n.t("binder:notices.disposed", { copies: countText(1, "copies"), status: disposalLabel(status) }),
      i18n.t("binder:notices.disposeOneFailed"),
      (undoWindow) => copies.disposeCopies.mutateAsync({ ids: [copyId], status, undoWindow }),
    );
  }

  async function restoreCopy(copyId: string) {
    try {
      await copies.updateCopy.mutateAsync({
        id: copyId,
        changes: {
          status: "owned",
          disposed_at: null,
          disposal_price: null,
        },
      });
      notify.info(i18n.t("binder:notices.restored"));
    } catch (error) {
      notify.error(failureText(i18n.t("binder:notices.restoreFailed"), error));
    }
  }

  function deleteCopy(copyId: string) {
    void runUndoable(
      notify,
      i18n.t("binder:notices.deletedCopies", { copies: countText(1, "copies") }),
      i18n.t("binder:notices.deleteOneFailed"),
      (undoWindow) => copies.deleteCopies.mutateAsync({ ids: [copyId], undoWindow }),
    );
  }

  const isPending =
    copies.addCopy.isPending ||
    copies.addCopyToDeck.isPending ||
    copies.updateCopy.isPending ||
    copies.removeOrDisposeCopy.isPending ||
    copies.moveCopyToLocation.isPending;

  return {
    copies,
    binders: bindersQuery.binders,
    bindersQuery,
    bindersError: bindersQuery.error,
    realtimeError:
      copies.realtimeError ?? bindersQuery.realtimeError ?? null,
    bindersLoading: bindersQuery.isLoading,
    cardToAdd,
    requestAdd,
    closeAdd: () => setCardToAdd(null),
    addCopy,
    updateCopy,
    disposeCopy,
    restoreCopy,
    deleteCopy,
    isPending,
  };
}
