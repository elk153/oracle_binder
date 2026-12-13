import { useTranslation } from "react-i18next";
import { useForm, useStore } from "@tanstack/react-form";
import type { FormEvent } from "react";
import useCopyValueLabel, { useLanguageOptions } from "./useCopyValueLabel.ts";
import type { Tables } from "../../types/database.ts";
import type { BinderCopy } from "./useBinderCopies.ts";
import type { Deck } from "../decks/useDeckManagement.ts";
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

/** Field errors are message keys, translated when shown. */
type FieldError = "priceInvalid" | "deckNeedsOwned";

function optionsWithCurrent(options: readonly string[], current: string): string[] {
  return current && !options.includes(current)
    ? [...options, current]
    : [...options];
}

/**
 * D-096: the copy fields run on TanStack Form. In edit mode Save stays off
 * until a field differs from the saved copy; the price and the deck storage
 * (owned copies only, re-checked when the status changes) show their message
 * under the field.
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

  const form = useForm({
    defaultValues: toCopyDraft(initialCopy, initialDeckId, initialLanguage),
    onSubmit: ({ value }) => onSave(toCopyValues(value)),
  });
  const status = useStore(form.store, (state) => state.values.status);
  const isUnchanged = useStore(form.store, (state) => state.isDefaultValue);
  const canSubmit = useStore(form.store, (state) => state.canSubmit);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    void form.handleSubmit();
  }

  const fieldError = (errors: readonly unknown[]) => {
    const key = errors.find((error): error is FieldError => typeof error === "string");
    return key ? (
      <span className="binder-copy-form__error" role="alert">
        {t(`copyForm.${key}`)}
      </span>
    ) : null;
  };

  // The five optional lists: "" means not set.
  const optionalSelect = (
    name: "acquisitionType" | "acquisitionFormat" | "condition" | "finish" | "language",
    label: string,
    placeholder: string,
    options: readonly string[],
  ) => (
    <form.Field name={name}>
      {(field) => (
        <label className="field field--soft">
          {label}
          <select
            className="field__input field__input--soft"
            value={field.state.value}
            onChange={(event) => field.handleChange(event.currentTarget.value)}
            onBlur={field.handleBlur}
          >
            <option value="">{placeholder}</option>
            {optionsWithCurrent(options, field.state.value).map((value) => (
              <option key={value} value={value}>
                {valueLabel(value)}
              </option>
            ))}
          </select>
        </label>
      )}
    </form.Field>
  );

  return (
    <form className="binder-fields binder-copy-form" onSubmit={submit}>
      <label className="field field--soft">
        {t("copyForm.card")}
        <input className="field__input field__input--soft" value={cardName} readOnly />
      </label>
      <form.Field
        name="storageLocation"
        validators={{
          onChangeListenTo: ["status"],
          onChange: ({ value, fieldApi }): FieldError | undefined =>
            isValidStorage(value, fieldApi.form.getFieldValue("status"))
              ? undefined
              : "deckNeedsOwned",
        }}
      >
        {(field) => (
          <label className="field field--soft">
            {t("copyForm.storage")}
            <select
              className="field__input field__input--soft"
              value={field.state.value}
              onChange={(event) => field.handleChange(event.currentTarget.value)}
              onBlur={field.handleBlur}
              aria-invalid={field.state.meta.errors.length > 0}
            >
              <option value="loose">{tGlossary("loose")}</option>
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
                    <option
                      key={deck.id}
                      value={`deck:${deck.id}`}
                      disabled={status !== "owned"}
                    >
                      {deck.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {fieldError(field.state.meta.errors)}
          </label>
        )}
      </form.Field>
      {initialCopy ? (
        <form.Field name="status">
          {(field) => (
            <label className="field field--soft">
              {t("copyForm.status")}
              <select
                className="field__input field__input--soft"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.currentTarget.value)}
                onBlur={field.handleBlur}
              >
                {optionsWithCurrent(COPY_STATUSES, field.state.value).map((value) => (
                  <option key={value} value={value}>
                    {statusLabel(value)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </form.Field>
      ) : (
        <label className="field field--soft">
          {t("copyForm.status")}
          <input className="field__input field__input--soft" value={tCommon("status.owned")} readOnly />
        </label>
      )}
      {optionalSelect("acquisitionType", t("copyForm.acquisitionType"), t("copyForm.selectType"), ACQUISITION_TYPES)}
      {optionalSelect("acquisitionFormat", t("copyForm.acquisitionFormat"), t("copyForm.selectFormat"), ACQUISITION_FORMATS)}
      {optionalSelect("condition", t("copyForm.condition"), t("copyForm.selectCondition"), CONDITIONS)}
      {optionalSelect("finish", t("copyForm.finish"), t("copyForm.selectFinish"), FINISHES)}
      {optionalSelect("language", t("copyForm.language"), t("copyForm.selectLanguage"), languageOptions)}
      <form.Field
        name="purchasePrice"
        validators={{
          onChange: ({ value }): FieldError | undefined =>
            isValidPrice(value) ? undefined : "priceInvalid",
        }}
      >
        {(field) => (
          <label className="field field--soft">
            {t("copyForm.price")}
            <span className="binder-copy-form__price">
              <input
                className="field__input field__input--soft binder-copy-form__price-input"
                type="number"
                min="0"
                step="0.01"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.currentTarget.value)}
                onBlur={field.handleBlur}
                aria-invalid={field.state.meta.errors.length > 0}
              />
              <span className="binder-copy-form__price-unit" aria-hidden="true">EUR</span>
            </span>
            {fieldError(field.state.meta.errors)}
          </label>
        )}
      </form.Field>
      <form.Field name="acquiredAt">
        {(field) => (
          <label className="field field--soft">
            {t("copyForm.acquired")}
            <input
              className="field__input field__input--soft binder-copy-form__date"
              type="date"
              value={field.state.value}
              onChange={(event) => field.handleChange(event.currentTarget.value)}
              onBlur={field.handleBlur}
            />
          </label>
        )}
      </form.Field>
      <form.Field name="location">
        {(field) => (
          <label className="field field--soft">
            {t("copyForm.location")}
            <input
              className="field__input field__input--soft"
              value={field.state.value}
              onChange={(event) => field.handleChange(event.currentTarget.value)}
              onBlur={field.handleBlur}
              maxLength={200}
            />
          </label>
        )}
      </form.Field>
      <form.Field name="notes">
        {(field) => (
          <label className="field field--soft">
            {t("copyForm.notes")}
            <textarea
              className="field__input field__input--soft binder-copy-form__notes"
              value={field.state.value}
              onChange={(event) => field.handleChange(event.currentTarget.value)}
              onBlur={field.handleBlur}
              rows={2}
              maxLength={2000}
            />
          </label>
        )}
      </form.Field>
      <div className="binder-actions">
        <button
          type="submit"
          className="binder-button binder-button--primary"
          disabled={isSaving || !canSubmit || (initialCopy !== undefined && isUnchanged)}
          aria-busy={isSaving || undefined}
        >
          {isSaving ? tCommon("actions.saving") : t("copyForm.save")}
        </button>
        <button type="button" className="binder-button" onClick={onCancel} disabled={isSaving}>
          {tCommon("actions.cancel")}
        </button>
      </div>
    </form>
  );
}
