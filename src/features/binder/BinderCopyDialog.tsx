import { useTranslation } from "react-i18next";
import "../../locales/binder.ts";
import type { Tables } from "../../types/database.ts";
import type { CardBrowserCard } from "../card-browser/types.ts";
import { languageNameOfCode } from "../cardLanguages.ts";
import type { Deck } from "../decks/useDeckManagement.ts";
import ModalDialog from "../dialog/ModalDialog.tsx";
import BinderCopyForm, { type CopyFormValues } from "./BinderCopyForm.tsx";
import type { BinderCopy } from "./useBinderCopies.ts";
import "./Binder.css";

type Binder = Tables<"binders">;

type BinderCopyDialogProps = {
  card: Pick<CardBrowserCard, "name" | "lang">;
  binders: Binder[];
  decks: Deck[];
  /** Edit this copy (number: its place in the popover list); add when left out. */
  edit?: { copy: BinderCopy; deckId?: string; number: number };
  onSave: (values: CopyFormValues) => Promise<void>;
  onClose: () => void;
  isSaving: boolean;
};

/**
 * D-096: the copy form in a pop-up, to add a copy (card actions) or edit one
 * (Binder copies popover). Two columns on a wide screen so the whole form is
 * visible; a bottom sheet on a phone (ModalDialog).
 */
export default function BinderCopyDialog({
  card,
  binders,
  decks,
  edit,
  onSave,
  onClose,
  isSaving,
}: BinderCopyDialogProps) {
  const { t } = useTranslation("binder");

  return (
    <ModalDialog
      className="binder-copy-dialog"
      title={
        edit
          ? t("copyForm.editTitle", { name: card.name, number: edit.number })
          : t("copyForm.addTitle", { name: card.name })
      }
      closeLabel={edit ? t("copyForm.closeEdit") : t("copyForm.closeAdd")}
      onClose={onClose}
      canClose={!isSaving}
    >
      <BinderCopyForm
        cardName={card.name}
        binders={binders}
        decks={decks}
        initialCopy={edit?.copy}
        initialDeckId={edit?.deckId}
        // D-074: a copy added from a non-English printing starts in its
        // language; an English printing keeps the field empty, as before.
        initialLanguage={
          !edit && card.lang && card.lang !== "en" ? languageNameOfCode(card.lang) : null
        }
        onSave={(values) => void onSave(values)}
        onCancel={onClose}
        isSaving={isSaving}
      />
    </ModalDialog>
  );
}
