import { useTranslation } from "react-i18next";
import useCopyValueLabel, { useLanguageOptions } from "./useCopyValueLabel.ts";
import { useState, type FormEvent } from "react";
import type { Tables } from "../../types/database.ts";
import type {
  BinderCopy,
  BinderCopyUpdate,
} from "./useBinderCopies.ts";
import type { Deck } from "../decks/useDeckManagement.ts";
import {
  ACQUISITION_FORMATS,
  ACQUISITION_TYPES,
  CONDITIONS,
  FINISHES,
  optionalText,
} from "./copyOptions.ts";

type Binder = Tables<"binders">;
export type CopyFormValues = Omit<
  BinderCopyUpdate,
  | "id"
  | "user_id"
  | "scryfall_id"
  | "rarity"
  | "created_at"
  | "updated_at"
  | "disposed_at"
  | "disposal_price"
> & { deck_id?: string | null };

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

function dateInputValue(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

function optionsWithCurrent(options: readonly string[], current: string): string[] {
  return current && !options.includes(current)
    ? [...options, current]
    : [...options];
}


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
  const [storageLocation, setStorageLocation] = useState(
    initialDeckId
      ? `deck:${initialDeckId}`
      : initialCopy?.binder_id
        ? `binder:${initialCopy.binder_id}`
        : "loose",
  );
  const [status, setStatus] = useState(initialCopy?.status ?? "owned");
  const [acquisitionType, setAcquisitionType] = useState(
    initialCopy?.acquisition_type ?? "",
  );
  const [acquisitionFormat, setAcquisitionFormat] = useState(
    initialCopy?.acquisition_format ?? "",
  );
  const [condition, setCondition] = useState(initialCopy?.condition ?? "");
  const [finish, setFinish] = useState(initialCopy?.finish ?? "");
  const [language, setLanguage] = useState(initialCopy?.language ?? initialLanguage ?? "");
  const [purchasePrice, setPurchasePrice] = useState(
    initialCopy?.purchase_price?.toString() ?? "",
  );
  const [acquiredAt, setAcquiredAt] = useState(
    dateInputValue(initialCopy?.acquired_at),
  );
  const [location, setLocation] = useState(initialCopy?.location ?? "");
  const [notes, setNotes] = useState(initialCopy?.notes ?? "");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const price = purchasePrice.trim() ? Number(purchasePrice) : null;
    if (price !== null && (!Number.isFinite(price) || price < 0)) return;

    const [destinationType, destinationId] = storageLocation.split(":");
    onSave({
      binder_id:
        destinationType === "binder" ? destinationId || null : null,
      deck_id: destinationType === "deck" ? destinationId || null : null,
      status,
      acquisition_type: optionalText(acquisitionType),
      acquisition_format: optionalText(acquisitionFormat),
      condition: optionalText(condition),
      finish: optionalText(finish),
      language: optionalText(language),
      purchase_price: price,
      acquired_at: acquiredAt ? `${acquiredAt}T00:00:00.000Z` : null,
      location: optionalText(location),
      notes: optionalText(notes),
    });
  }

  return (
    <form className="binder-fields binder-copy-form" onSubmit={submit}>
      <label className="field field--soft">
        {t("copyForm.card")}
        <input className="field__input field__input--soft" value={cardName} readOnly />
      </label>
      <label className="field field--soft">
        {t("copyForm.storage")}
        <select
          className="field__input field__input--soft"
          value={storageLocation}
          onChange={(event) => setStorageLocation(event.currentTarget.value)}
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
      </label>
      {initialCopy ? (
        <label className="field field--soft">
          {t("copyForm.status")}
          <select
            className="field__input field__input--soft"
            value={status}
            onChange={(event) => setStatus(event.currentTarget.value)}
          >
            {optionsWithCurrent(COPY_STATUSES, status).map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label className="field field--soft">
          {t("copyForm.status")}
          <input className="field__input field__input--soft" value={tCommon("status.owned")} readOnly />
        </label>
      )}
      <label className="field field--soft">
        {t("copyForm.acquisitionType")}
        <select
          className="field__input field__input--soft"
          value={acquisitionType}
          onChange={(event) => setAcquisitionType(event.currentTarget.value)}
        >
          <option value="">{t("copyForm.selectType")}</option>
          {optionsWithCurrent(ACQUISITION_TYPES, acquisitionType).map((value) => (
            <option key={value} value={value}>
              {valueLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="field field--soft">
        {t("copyForm.acquisitionFormat")}
        <select
          className="field__input field__input--soft"
          value={acquisitionFormat}
          onChange={(event) => setAcquisitionFormat(event.currentTarget.value)}
        >
          <option value="">{t("copyForm.selectFormat")}</option>
          {optionsWithCurrent(ACQUISITION_FORMATS, acquisitionFormat).map((value) => (
            <option key={value} value={value}>
              {valueLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="field field--soft">
        {t("copyForm.condition")}
        <select
          className="field__input field__input--soft"
          value={condition}
          onChange={(event) => setCondition(event.currentTarget.value)}
        >
          <option value="">{t("copyForm.selectCondition")}</option>
          {optionsWithCurrent(CONDITIONS, condition).map((value) => (
            <option key={value} value={value}>
              {valueLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="field field--soft">
        {t("copyForm.finish")}
        <select
          className="field__input field__input--soft"
          value={finish}
          onChange={(event) => setFinish(event.currentTarget.value)}
        >
          <option value="">{t("copyForm.selectFinish")}</option>
          {optionsWithCurrent(FINISHES, finish).map((value) => (
            <option key={value} value={value}>
              {valueLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="field field--soft">
        {t("copyForm.language")}
        <select
          className="field__input field__input--soft"
          value={language}
          onChange={(event) => setLanguage(event.currentTarget.value)}
        >
          <option value="">{t("copyForm.selectLanguage")}</option>
          {optionsWithCurrent(languageOptions, language).map((value) => (
            <option key={value} value={value}>
              {valueLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="field field--soft">
        {t("copyForm.price")}
        <span className="binder-copy-form__price">
          <input
            className="field__input field__input--soft binder-copy-form__price-input"
            type="number"
            min="0"
            step="0.01"
            value={purchasePrice}
            onChange={(event) => setPurchasePrice(event.currentTarget.value)}
          />
          <span className="binder-copy-form__price-unit" aria-hidden="true">EUR</span>
        </span>
      </label>
      <label className="field field--soft">
        {t("copyForm.acquired")}
        <input
          className="field__input field__input--soft binder-copy-form__date"
          type="date"
          value={acquiredAt}
          onChange={(e) => setAcquiredAt(e.currentTarget.value)}
        />
      </label>
      <label className="field field--soft">
        {t("copyForm.location")}
        <input className="field__input field__input--soft" value={location} onChange={(e) => setLocation(e.currentTarget.value)} maxLength={200} />
      </label>
      <label className="field field--soft">
        {t("copyForm.notes")}
        <textarea className="field__input field__input--soft binder-copy-form__notes" value={notes} onChange={(e) => setNotes(e.currentTarget.value)} rows={2} maxLength={2000} />
      </label>
      <div className="binder-actions">
        <button type="submit" className="binder-button binder-button--primary" disabled={isSaving}>
          {isSaving ? tCommon("actions.saving") : t("copyForm.save")}
        </button>
        <button type="button" className="binder-button" onClick={onCancel} disabled={isSaving}>
          {tCommon("actions.cancel")}
        </button>
      </div>
    </form>
  );
}
