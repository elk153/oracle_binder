import { useTranslation } from "react-i18next";
import { useStore } from "@tanstack/react-form";
import useCopyValueLabel, { useLanguageOptions } from "./useCopyValueLabel.ts";
import type { Tables } from "../../types/database.ts";
import type { BinderCopy } from "./useBinderCopies.ts";
import type { Deck } from "../decks/useDeckManagement.ts";
import { useAppForm } from "../forms/useAppForm.ts";
import type { SelectOption } from "../forms/fields.tsx";
import {
  ACQUISITION_FORMATS,
  ACQUISITION_TYPES,
  CONDITIONS,
  FINISHES,
} from "./copyOptions.ts";
import {
  isValidPrice,
  isValidStorage,
  toCopyDraft,
  toCopyValues,
  type CopyFormValues,
} from "./copyFormValues.ts";

export type { CopyFormValues } from "./copyFormValues.ts";

type Binder = Tables<"binders">;

type BinderCopyFormProps = {
  cardName: string;
  binders: Binder[];
  decks: Deck[];
  initialCopy?: BinderCopy;
  initialDeckId?: string;
  /** D-074: the language a new copy starts with (its printing's language). */
  initialLanguage?: string | null;
  onSave: (values: CopyFormValues) => void;
  onCancel: () => void;
  isSaving: boolean;
};

const COPY_STATUSES = ["owned", "sold", "lost", "given_away"] as const;

/**
 * D-096: the copy fields, on the shared form kit (TanStack Form). In edit
 * mode Save stays off until a field differs from the saved copy; the price
 * and the deck storage (owned copies only, re-checked when the status
 * changes) show their message under the field.
 */
export default function BinderCopyForm({
  cardName,
  binders,
  decks,
  initialCopy,
  initialDeckId,
  initialLanguage,
  onSave,
  onCancel,
  isSaving,
}: BinderCopyFormProps) {
  const { t } = useTranslation("binder");
  const { t: tCommon } = useTranslation();
  const { t: tGlossary } = useTranslation("glossary");
  const valueLabel = useCopyValueLabel();
  const languageOptions = useLanguageOptions();
  // Statuses the app knows get their translated name; others show as stored.
  const statusLabel = (value: string) =>
    COPY_STATUSES.some((known) => known === value)
      ? tCommon(`status.${value as (typeof COPY_STATUSES)[number]}`)
      : value.replaceAll("_", " ");
  const valueOptions = (values: readonly string[]): SelectOption[] =>
    values.map((value) => ({ value, label: valueLabel(value) }));

  const form = useAppForm({
    defaultValues: toCopyDraft(initialCopy, initialDeckId, initialLanguage),
    onSubmit: ({ value }) => {
      if (!isSaving) onSave(toCopyValues(value));
    },
  });
  const status = useStore(form.store, (state) => state.values.status);

  return (
    <form.AppForm>
      <form.Form look="soft" className="binder-fields binder-copy-form">
        <label className="field field--soft">
          {t("copyForm.card")}
          <input className="field__input field__input--soft" value={cardName} readOnly />
        </label>
        <form.AppField
          name="storageLocation"
          validators={{
            onChangeListenTo: ["status"],
            onChange: ({ value, fieldApi }) =>
              isValidStorage(value, fieldApi.form.getFieldValue("status"))
                ? undefined
                : ({ key: "deckNeedsOwned" } as const),
          }}
        >
          {(field) => (
            <field.SelectField
              label={t("copyForm.storage")}
              options={[{ value: "loose", label: tGlossary("loose") }]}
            >
              {binders.length > 0 && (
                <optgroup label={tGlossary("binders")}>
                  {binders.map((binder) => (
                    <option key={binder.id} value={`binder:${binder.id}`}>
                      {binder.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {decks.length > 0 && (
                <optgroup label={tGlossary("decks")}>
                  {decks.map((deck) => (
                    <option key={deck.id} value={`deck:${deck.id}`} disabled={status !== "owned"}>
                      {deck.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </field.SelectField>
          )}
        </form.AppField>
        {initialCopy ? (
          <form.AppField name="status">
            {(field) => (
              <field.SelectField
                label={t("copyForm.status")}
                options={COPY_STATUSES.map((value) => ({ value, label: statusLabel(value) }))}
                currentLabel={statusLabel}
              />
            )}
          </form.AppField>
        ) : (
          <label className="field field--soft">
            {t("copyForm.status")}
            <input className="field__input field__input--soft" value={tCommon("status.owned")} readOnly />
          </label>
        )}
        <form.AppField name="acquisitionType">
          {(field) => (
            <field.SelectField
              label={t("copyForm.acquisitionType")}
              placeholder={t("copyForm.selectType")}
              options={valueOptions(ACQUISITION_TYPES)}
              currentLabel={valueLabel}
            />
          )}
        </form.AppField>
        <form.AppField name="acquisitionFormat">
          {(field) => (
            <field.SelectField
              label={t("copyForm.acquisitionFormat")}
              placeholder={t("copyForm.selectFormat")}
              options={valueOptions(ACQUISITION_FORMATS)}
              currentLabel={valueLabel}
            />
          )}
        </form.AppField>
        <form.AppField name="condition">
          {(field) => (
            <field.SelectField
              label={t("copyForm.condition")}
              placeholder={t("copyForm.selectCondition")}
              options={valueOptions(CONDITIONS)}
              currentLabel={valueLabel}
            />
          )}
        </form.AppField>
        <form.AppField name="finish">
          {(field) => (
            <field.SelectField
              label={t("copyForm.finish")}
              placeholder={t("copyForm.selectFinish")}
              options={valueOptions(FINISHES)}
              currentLabel={valueLabel}
            />
          )}
        </form.AppField>
        <form.AppField name="language">
          {(field) => (
            <field.SelectField
              label={t("copyForm.language")}
              placeholder={t("copyForm.selectLanguage")}
              options={valueOptions(languageOptions)}
              currentLabel={valueLabel}
            />
          )}
        </form.AppField>
        <form.AppField
          name="purchasePrice"
          validators={{
            onChange: ({ value }) =>
              isValidPrice(value) ? undefined : ({ key: "priceInvalid" } as const),
          }}
        >
          {(field) => (
            <field.NumberField
              label={t("copyForm.price")}
              unit="EUR"
              min="0"
              step="0.01"
              inputMode="decimal"
            />
          )}
        </form.AppField>
        <form.AppField name="acquiredAt">
          {(field) => <field.DateField label={t("copyForm.acquired")} />}
        </form.AppField>
        <form.AppField name="location">
          {(field) => <field.TextField label={t("copyForm.location")} maxLength={200} />}
        </form.AppField>
        <form.AppField name="notes">
          {(field) => (
            <field.TextAreaField
              label={t("copyForm.notes")}
              className="binder-copy-form__wide"
              controlClassName="binder-copy-form__notes"
              rows={2}
              maxLength={2000}
            />
          )}
        </form.AppField>
        <div className="binder-actions">
          <form.SubmitButton
            className="binder-button binder-button--primary"
            isBusy={isSaving}
            busyLabel={tCommon("actions.saving")}
            requireChange={initialCopy !== undefined}
          >
            {t("copyForm.save")}
          </form.SubmitButton>
          <button type="button" className="binder-button" onClick={onCancel} disabled={isSaving}>
            {tCommon("actions.cancel")}
          </button>
        </div>
      </form.Form>
    </form.AppForm>
  );
}
