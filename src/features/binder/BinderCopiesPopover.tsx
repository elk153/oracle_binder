import { useTranslation } from "react-i18next";
import useCopyValueLabel from "./useCopyValueLabel.ts";
import { formatEur } from "../../i18n/format.ts";
import { useState } from "react";
import type { Tables } from "../../types/database.ts";
import type { CardBrowserCard } from "../card-browser/types.ts";
import BinderCopyForm, { type CopyFormValues } from "./BinderCopyForm.tsx";
import type { BinderCopy } from "./useBinderCopies.ts";
import type { Deck, DeckCard } from "../decks/useDeckManagement.ts";
import "./Binder.css";

type Binder = Tables<"binders">;

type BinderCopiesPopoverProps = {
  card: CardBrowserCard;
  copies: BinderCopy[];
  binders: Binder[];
  deckCards: DeckCard[];
  decks: Deck[];
  isBusy: boolean;
  onAdd: () => void;
  onUpdate: (copy: BinderCopy, values: CopyFormValues) => Promise<boolean>;
  onDispose: (copy: BinderCopy, status: "sold" | "lost" | "given_away") => void;
  onRestore: (copy: BinderCopy) => void;
  onDelete: (copy: BinderCopy) => void;
  onClose: () => void;
};

function describeCopy(
  copy: BinderCopy,
  location: string,
  valueLabel: (value: string) => string,
  paid: (price: number) => string,
): string[] {
  const details = [
    location,
    copy.condition && valueLabel(copy.condition),
    copy.finish && valueLabel(copy.finish),
    copy.language && valueLabel(copy.language),
    copy.purchase_price === null ? null : paid(copy.purchase_price),
    copy.location,
    copy.notes,
  ];
  return details.filter((value): value is string => Boolean(value));
}

export default function BinderCopiesPopover({
  card,
  copies,
  binders,
  deckCards,
  decks,
  isBusy,
  onAdd,
  onUpdate,
  onDispose,
  onRestore,
  onDelete,
  onClose,
}: BinderCopiesPopoverProps) {
  const { t, i18n } = useTranslation("binder");
  const { t: tCommon } = useTranslation();
  const { t: tGlossary } = useTranslation("glossary");
  const valueLabel = useCopyValueLabel();
  const paid = (price: number) =>
    t("popover.paid", { price: formatEur(String(price), i18n.language) ?? price });
  const statusLabel = (status: string) =>
    status === "owned" || status === "sold" || status === "lost" || status === "given_away"
      ? tCommon(`status.${status}`)
      : status.replaceAll("_", " ");
  const [showHistory, setShowHistory] = useState(false);
  const [editingCopyId, setEditingCopyId] = useState<string | null>(null);
  const ownedCopies = copies.filter((copy) => copy.status === "owned");
  const disposedCopies = copies.filter((copy) => copy.status !== "owned");
  const visibleCopies = showHistory ? copies : ownedCopies;

  return (
    <section
      className="binder-copy-popover"
      aria-label={t("popover.label", { name: card.name })}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header className="binder-copy-popover__header">
        <strong className="binder-copy-popover__title">{card.name}</strong>
        <span className="binder-copy-popover__meta">{t("popover.owned", { count: ownedCopies.length })}</span>
        <button type="button" className="binder-copy-popover__close" aria-label={t("popover.close")} onClick={onClose}>
          ×
        </button>
      </header>
      <div className="binder-actions">
        <button type="button" className="binder-button binder-button--primary" onClick={onAdd} disabled={isBusy}>
          {t("popover.addAnother")}
        </button>
        <button
          className="binder-button"
          type="button"
          onClick={() => setShowHistory((visible) => !visible)}
          aria-expanded={showHistory}
        >
          {showHistory ? t("popover.hideHistory") : t("popover.history", { count: disposedCopies.length })}
        </button>
      </div>
      {visibleCopies.length === 0 ? (
        <p className="binder-copy-popover__empty">
          {showHistory ? t("popover.noHistory") : t("popover.noOwned")}
        </p>
      ) : (
        <ul className="binder-copy-popover__list">
          {visibleCopies.map((copy, index) => {
            const deckEntry = deckCards.find(
              (entry) => entry.binder_card_id === copy.id,
            );
            const deckName = deckEntry
              ? decks.find((deck) => deck.id === deckEntry.deck_id)?.name
              : undefined;
            const location = deckEntry
              ? t("popover.inDeck", { name: deckName ?? t("popover.unknownDeck") })
              : copy.binder_id
                ? binders.find((binder) => binder.id === copy.binder_id)?.name ??
                  t("popover.unknownBinder")
                : tGlossary("loose");
            return (
              <li key={copy.id} className="binder-copy-popover__copy">
                <div className="binder-copy-popover__copy-heading">
                  <strong>{t("popover.copy", { number: index + 1 })}</strong>
                  <span className="binder-copy-popover__meta">{statusLabel(copy.status)}</span>
                  {deckEntry && (
                    <span className="binder-copy-popover__meta">
                      {t("popover.inDeck", { name: deckName ?? t("popover.unknownDeck") })}
                    </span>
                  )}
                </div>
                {editingCopyId === copy.id ? (
                  <BinderCopyForm
                    cardName={card.name}
                    binders={binders}
                    decks={decks}
                    initialCopy={copy}
                    initialDeckId={deckEntry?.deck_id}
                    onSave={async (values) => {
                      if (await onUpdate(copy, values)) {
                        setEditingCopyId(null);
                      }
                    }}
                    onCancel={() => setEditingCopyId(null)}
                    isSaving={isBusy}
                  />
                ) : (
                  <>
                    <p className="binder-copy-popover__text">
                      {describeCopy(copy, location, valueLabel, paid).join(" · ") ||
                        t("popover.noDetails")}
                    </p>
                    <div className="binder-actions">
                      <button
                        type="button"
                        className="binder-button binder-button--primary"
                        onClick={() => setEditingCopyId(copy.id)}
                        disabled={isBusy}
                      >
                        {tCommon("actions.edit")}
                      </button>
                      {copy.status === "owned" ? (
                        <>
                          <button
                            className="binder-button"
                            type="button"
                            onClick={() => onDispose(copy, "sold")}
                            disabled={isBusy}
                          >
                            {tCommon("status.sold")}
                          </button>
                          <button
                            className="binder-button"
                            type="button"
                            onClick={() => onDispose(copy, "lost")}
                            disabled={isBusy}
                          >
                            {tCommon("status.lost")}
                          </button>
                          <button
                            className="binder-button"
                            type="button"
                            onClick={() => onDispose(copy, "given_away")}
                            disabled={isBusy}
                          >
                            {tCommon("status.given_away")}
                          </button>
                        </>
                      ) : (
                        <button
                          className="binder-button"
                          type="button"
                          onClick={() => onRestore(copy)}
                          disabled={isBusy}
                        >
                          {t("popover.restore")}
                        </button>
                      )}
                      <button
                        className="binder-button"
                        type="button"
                        onClick={() => onDelete(copy)}
                        disabled={isBusy}
                      >
                        {tCommon("actions.delete")}
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
