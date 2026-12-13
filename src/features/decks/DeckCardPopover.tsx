import i18n from "i18next";
import { useTranslation } from "react-i18next";
import useCopyValueLabel from "../binder/useCopyValueLabel.ts";
import "../../locales/decks.ts";
import { useMemo, useState } from "react";
import type { BinderCopy } from "../binder/useBinderCopies.ts";
import type { CardBrowserCard } from "../card-browser/types.ts";
import { DISPOSAL_STATUSES, disposalLabel, errorText } from "../selection/selectionActions.ts";
import { useNotify } from "../notifications/NotificationContext.ts";
import type {
  Deck,
  DeckActions,
  DeckCard,
  DeckCardChanges,
} from "./useDeckManagement.ts";
import type { DeckEntryActions } from "./deckEntryActions.ts";
import { useAppForm } from "../forms/useAppForm.ts";
import NewDeckForm from "./NewDeckForm.tsx";

type DeckCardPopoverProps = {
  card: CardBrowserCard;
  copies: BinderCopy[];
  actions: DeckActions;
  /** D-079 take-out actions (remove, dispose, delete); hidden without. */
  entryActions?: DeckEntryActions;
  onClose: () => void;
};

type DeckCardDraft = {
  deck_id: string;
  kind: DeckCard["kind"];
  binder_card_id: string | null;
};

/** "Binder copy", "Proxy" or "Virtual" in the current language (D-075). */
function kindLabel(kind: string): string {
  if (kind === "binder") return i18n.t("decks:popover.binderCopy");
  if (kind === "proxy" || kind === "virtual") return i18n.t(`glossary:kind.${kind}`);
  return kind;
}

function entryLabel(entry: DeckCard, decks: Deck[]): string {
  const deckName =
    decks.find((deck) => deck.id === entry.deck_id)?.name ?? i18n.t("decks:popover.unknownDeck");
  return `${deckName} · ${kindLabel(entry.kind)}`;
}

function copyLocationLabel(
  copy: BinderCopy,
  actions: DeckActions,
): string {
  const deckEntry = actions.deckCards.find(
    (entry) => entry.binder_card_id === copy.id,
  );
  if (deckEntry) {
    const deckName =
      actions.decks.find((deck) => deck.id === deckEntry.deck_id)?.name ??
      i18n.t("decks:popover.unknownDeck");
    return i18n.t("decks:popover.inDeck", { name: deckName });
  }
  return copy.binder_id ? i18n.t("decks:popover.binderCopy") : i18n.t("decks:popover.looseCopy");
}

export default function DeckCardPopover({
  card,
  copies,
  actions,
  entryActions,
  onClose,
}: DeckCardPopoverProps) {
  const { t } = useTranslation("decks");
  const { t: tCommon } = useTranslation();
  const { t: tGlossary } = useTranslation("glossary");
  const valueLabel = useCopyValueLabel();
  const [drafts, setDrafts] = useState<Record<string, DeckCardDraft>>({});
  // Where each owned entry's copy goes on "Remove from deck" ("" = not
  // chosen yet, "loose" = Loose, otherwise a binder id). D-079 asks every time.
  const [removeTo, setRemoveTo] = useState<Record<string, string>>({});
  // Form hints of the entry rows ("Choose an owned copy.") stay in the
  // popover; results and failures of requests go to the app-wide
  // notification stack (D-080). The add form shows its own field messages.
  const [error, setError] = useState<string | null>(null);
  const notify = useNotify();
  const [isSaving, setIsSaving] = useState(false);
  const isBusy = isSaving || actions.isPending;

  const entries = actions.deckCards.filter(
    (entry) => entry.scryfall_id === card.id,
  );
  const assignedCopyIds = useMemo(
    () =>
      new Set(
        actions.deckCards
          .filter((entry) => entry.binder_card_id)
          .map((entry) => entry.binder_card_id),
      ),
    [actions.deckCards],
  );
  const ownedCopies = copies.filter(
    (copy) => copy.status === "owned",
  );
  const availableCopies = ownedCopies.filter(
    (copy) => !assignedCopyIds.has(copy.id),
  );

  function setDraft(entry: DeckCard, changes: Partial<DeckCardDraft>) {
    setDrafts((current) => ({
      ...current,
      [entry.id]: {
        deck_id: current[entry.id]?.deck_id ?? entry.deck_id,
        kind: current[entry.id]?.kind ?? entry.kind,
        binder_card_id:
          current[entry.id]?.binder_card_id ?? entry.binder_card_id,
        ...changes,
      },
    }));
  }

  function getDraft(entry: DeckCard): DeckCardDraft {
    return (
      drafts[entry.id] ?? {
        deck_id: entry.deck_id,
        kind: entry.kind,
        binder_card_id: entry.binder_card_id,
      }
    );
  }

  async function runAction(action: () => Promise<unknown>, success: string) {
    setError(null);
    setIsSaving(true);
    try {
      await action();
      notify.info(success);
      return success;
    } catch (caught) {
      notify.error(
        tCommon("errors.withMessage", {
          failure: t("notices.popoverFailed", { name: card.name }),
          message: errorText(caught),
        }),
      );
      return null;
    } finally {
      setIsSaving(false);
    }
  }

  // D-096: the add form, on the shared form kit. Creating a deck above it
  // selects the new deck here.
  const addForm = useAppForm({
    defaultValues: {
      deckId: "",
      kind: "virtual" as DeckCard["kind"],
      binderCardId: "",
    },
    onSubmit: async ({ value }) => {
      await runAction(
        () =>
          actions.addDeckCard({
            // Chosen here so the entry shows at once (optimistic, D-071).
            id: crypto.randomUUID(),
            deck_id: value.deckId,
            kind: value.kind,
            binder_card_id: value.kind === "binder" ? value.binderCardId : null,
            scryfall_id: card.id,
          }),
        t("notices.added", { name: card.name }),
      );
    },
  });

  async function createDeck(name: string): Promise<boolean> {
    const result = await runAction(
      async () => {
        const deck = await actions.createDeck(name);
        addForm.setFieldValue("deckId", deck.id);
      },
      t("notices.deckCreated"),
    );
    return result !== null;
  }

  async function saveEntry(entry: DeckCard) {
    const draft = getDraft(entry);
    if (draft.kind === "binder" && !draft.binder_card_id) {
      setError(t("notices.chooseCopy"));
      return;
    }
    const changes: DeckCardChanges = {
      deck_id: draft.deck_id,
      kind: draft.kind,
      binder_card_id:
        draft.kind === "binder" ? draft.binder_card_id : null,
    };
    const result = await runAction(
      () => actions.updateDeckCard({ id: entry.id, changes }),
      t("notices.entryUpdated"),
    );
    if (result) {
      setDrafts((current) => {
        const next = { ...current };
        delete next[entry.id];
        return next;
      });
    }
  }

  return (
    <section
      className="binder-copy-popover deck-card-popover"
      aria-label={t("popover.label", { name: card.name })}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header className="binder-copy-popover__header">
        <strong className="binder-copy-popover__title">{card.name}</strong>
        <span className="binder-copy-popover__meta">{t("popover.inDecks", { count: entries.length })}</span>
        <button type="button" className="binder-copy-popover__close" aria-label={t("popover.close")} onClick={onClose}>
          ×
        </button>
      </header>

      {actions.isLoading ? (
        <p className="binder-copy-popover__empty" role="status">
          {t("popover.loading")}
        </p>
      ) : actions.error ? (
        <p className="deck-card-popover__error" role="alert">
          {t("popover.failed", { message: actions.error.message })}
        </p>
      ) : (
        <>
          {actions.decks.length === 0 && (
            <p className="binder-copy-popover__empty">
              {t("popover.createFirst")}
            </p>
          )}

          <NewDeckForm
            look="soft"
            className="binder-fields deck-card-popover__create"
            label={t("popover.newDeck")}
            submitLabel={t("popover.createDeck")}
            submitClassName="binder-button"
            isBusy={isBusy}
            onCreate={createDeck}
          />

          {actions.decks.length > 0 && (
            <addForm.AppForm>
              <addForm.Form look="soft" className="binder-fields deck-card-popover__add">
                <addForm.AppField
                  name="deckId"
                  validators={{
                    onSubmit: ({ value }) => (value ? undefined : { key: "deckRequired" as const }),
                  }}
                >
                  {(field) => (
                    <field.SelectField
                      label={t("popover.deck")}
                      placeholder={t("popover.chooseDeck")}
                      options={actions.decks.map((deck) => ({ value: deck.id, label: deck.name }))}
                    />
                  )}
                </addForm.AppField>
                <addForm.AppField
                  name="kind"
                  listeners={{
                    onChange: ({ value }) => {
                      if (value !== "binder") addForm.setFieldValue("binderCardId", "");
                    },
                  }}
                >
                  {(field) => (
                    <field.SelectField<DeckCard["kind"]>
                      label={t("popover.kind")}
                      options={[
                        { value: "binder", label: t("popover.binderCopy") },
                        { value: "proxy", label: tGlossary("kind.proxy") },
                        { value: "virtual", label: tGlossary("kind.virtual") },
                      ]}
                      parse={(value) =>
                        value === "binder" || value === "proxy" || value === "virtual" ? value : undefined
                      }
                    />
                  )}
                </addForm.AppField>
                <addForm.Subscribe selector={(state) => state.values.kind}>
                  {(kind) =>
                    kind === "binder" && (
                      <>
                        <addForm.AppField
                          name="binderCardId"
                          validators={{
                            onSubmit: ({ value }) =>
                              value ? undefined : { key: "copyRequired" as const },
                          }}
                        >
                          {(field) => (
                            <field.SelectField
                              label={t("popover.ownedCopy")}
                              placeholder={t("popover.chooseCopy")}
                              options={availableCopies.map((copy) => ({
                                value: copy.id,
                                label: `${copyLocationLabel(copy, actions)} · ${
                                  copy.condition ? valueLabel(copy.condition) : t("popover.conditionUnknown")
                                } · ${copy.finish ? valueLabel(copy.finish) : t("popover.finishUnknown")}`,
                              }))}
                            />
                          )}
                        </addForm.AppField>
                        {availableCopies.length === 0 && <span>{t("popover.noCopies")}</span>}
                      </>
                    )
                  }
                </addForm.Subscribe>
                <addForm.SubmitButton className="binder-button" isBusy={isBusy}>
                  {t("popover.addToDeck")}
                </addForm.SubmitButton>
              </addForm.Form>
            </addForm.AppForm>
          )}

          {entries.length > 0 && (
            <ul className="binder-copy-popover__list">
              {entries.map((entry) => {
                const draft = getDraft(entry);
                const entryCopies = ownedCopies.filter(
                  (copy) =>
                    copy.id === entry.binder_card_id ||
                    !assignedCopyIds.has(copy.id),
                );
                const dirty =
                  draft.deck_id !== entry.deck_id ||
                  draft.kind !== entry.kind ||
                  draft.binder_card_id !== entry.binder_card_id;

                return (
                  <li className="binder-copy-popover__copy" key={entry.id}>
                    <div className="binder-copy-popover__copy-heading">
                      <strong>{entryLabel(entry, actions.decks)}</strong>
                    </div>
                    <div className="binder-fields">
                      <label className="field field--soft">
                        {t("popover.deck")}
                        <select
                          className="field__input field__input--soft"
                          value={draft.deck_id}
                          onChange={(event) =>
                            setDraft(entry, {
                              deck_id: event.currentTarget.value,
                            })
                          }
                        >
                          {actions.decks.map((deck) => (
                            <option key={deck.id} value={deck.id}>
                              {deck.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field field--soft">
                        {t("popover.kind")}
                        <select
                          className="field__input field__input--soft"
                          value={draft.kind}
                          onChange={(event) => {
                            const nextKind = event.currentTarget.value as DeckCard["kind"];
                            setDraft(entry, {
                              kind: nextKind,
                              binder_card_id:
                                nextKind === "binder"
                                  ? draft.binder_card_id
                                  : null,
                            });
                          }}
                        >
                          <option value="binder">{t("popover.binderCopy")}</option>
                          <option value="proxy">{tGlossary("kind.proxy")}</option>
                          <option value="virtual">{tGlossary("kind.virtual")}</option>
                        </select>
                      </label>
                      {draft.kind === "binder" && (
                        <label className="field field--soft">
                          {t("popover.ownedCopy")}
                          <select
                            className="field__input field__input--soft"
                            value={draft.binder_card_id ?? ""}
                            onChange={(event) =>
                              setDraft(entry, {
                                binder_card_id:
                                  event.currentTarget.value || null,
                              })
                            }
                          >
                            <option value="">{t("popover.chooseCopy")}</option>
                            {entryCopies.map((copy) => (
                              <option key={copy.id} value={copy.id}>
                                {copyLocationLabel(copy, actions)} ·{" "}
                                {copy.condition ? valueLabel(copy.condition) : t("popover.conditionUnknown")} ·{" "}
                                {copy.finish ? valueLabel(copy.finish) : t("popover.finishUnknown")}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <div className="binder-actions">
                        <button
                          type="button"
                          className="binder-button binder-button--primary"
                          disabled={!dirty || isBusy}
                          onClick={() => void saveEntry(entry)}
                        >
                          {t("popover.save")}
                        </button>
                        <CoverButton
                          entry={entry}
                          decks={actions.decks}
                          disabled={isBusy}
                          onChoose={(entryId, success) =>
                            void runAction(
                              () => actions.setDeckCover({ deckId: entry.deck_id, entryId }),
                              success,
                            )
                          }
                        />
                      </div>
                      {entryActions && (
                        <EntryTakeOutActions
                          entry={entry}
                          cardName={card.name}
                          entryActions={entryActions}
                          destination={removeTo[entry.id] ?? ""}
                          onDestinationChange={(value) =>
                            setRemoveTo((current) => ({ ...current, [entry.id]: value }))
                          }
                          disabled={isBusy}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {error && (
        <p className="deck-card-popover__error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

type CoverButtonProps = {
  entry: DeckCard;
  decks: Deck[];
  disabled: boolean;
  onChoose: (entryId: string | null, success: string) => void;
};

/**
 * D-082: "Use as deck cover" for an entry, or "Use automatic cover" when the
 * entry already is its deck's chosen cover.
 */
function CoverButton({ entry, decks, disabled, onChoose }: CoverButtonProps) {
  const { t } = useTranslation("decks");
  const deck = decks.find((item) => item.id === entry.deck_id);
  if (!deck) return null;
  const isChosenCover = deck.cover_card_id === entry.id;
  return (
    <button
      type="button"
      className="binder-button"
      disabled={disabled}
      onClick={() =>
        isChosenCover
          ? onChoose(null, t("notices.coverAutomatic", { deck: deck.name }))
          : onChoose(entry.id, t("notices.coverChosen", { deck: deck.name }))
      }
    >
      {isChosenCover ? t("popover.useAutomaticCover") : t("popover.useAsCover")}
    </button>
  );
}

type EntryTakeOutActionsProps = {
  entry: DeckCard;
  cardName: string;
  entryActions: DeckEntryActions;
  destination: string;
  onDestinationChange: (value: string) => void;
  disabled: boolean;
};

/**
 * D-079 for one deck entry, with the same labels as the Decks selection bar:
 * Remove from deck (an owned copy needs a destination), Sold / Lost / Given
 * away for an owned copy, and Delete. Each shows Undo in the notification
 * stack (D-080).
 */
function EntryTakeOutActions({
  entry,
  cardName,
  entryActions,
  destination,
  onDestinationChange,
  disabled,
}: EntryTakeOutActionsProps) {
  const { t } = useTranslation("decks");
  const { t: tCommon } = useTranslation();
  const { t: tGlossary } = useTranslation("glossary");
  const owned = entry.kind === "binder" && Boolean(entry.binder_card_id);
  return (
    <>
      {owned && (
        <label className="field field--soft">
          {t("popover.copyGoesTo")}
          <select
            className="field__input field__input--soft"
            value={destination}
            onChange={(event) => onDestinationChange(event.currentTarget.value)}
          >
            <option value="">{t("page.chooseDestination")}</option>
            <option value="loose">{tGlossary("loose")}</option>
            {entryActions.binders.map((binder) => (
              <option key={binder.id} value={binder.id}>
                {binder.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="binder-actions">
        <button
          type="button"
          className="binder-button"
          disabled={disabled || (owned && !destination)}
          onClick={() =>
            entryActions.remove(
              entry,
              cardName,
              destination && destination !== "loose" ? destination : null,
            )
          }
        >
          {t("page.removeFromDeck")}
        </button>
        {owned &&
          DISPOSAL_STATUSES.map((option) => (
            <button
              key={option.value}
              type="button"
              className="binder-button"
              disabled={disabled}
              onClick={() => entryActions.dispose(entry, cardName, option.value)}
            >
              {disposalLabel(option.value)}
            </button>
          ))}
        <button
          type="button"
          className="binder-button"
          disabled={disabled}
          onClick={() => entryActions.delete(entry, cardName)}
        >
          {tCommon("actions.delete")}
        </button>
      </div>
    </>
  );
}
