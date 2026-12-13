import { useTranslation } from "react-i18next";
import "../../locales/scan.ts";
import useCopyValueLabel, { useLanguageOptions } from "../binder/useCopyValueLabel.ts";
import { useStore } from "@tanstack/react-form";
import type { Binder } from "../binder/useBinders.ts";
import type { Deck } from "../decks/useDeckManagement.ts";
import {
  ACQUISITION_FORMATS,
  ACQUISITION_TYPES,
  CONDITIONS,
  LANGUAGES,
  optionalText,
} from "../binder/copyOptions.ts";
import { isValidPrice } from "../binder/copyFormValues.ts";
import { useAppForm } from "../forms/useAppForm.ts";
import type { AddSession, AddTarget, AddType } from "./addSession.ts";
import "./AddSessionSetup.css";

type AddSessionSetupProps = {
  binders: Binder[];
  decks: Deck[];
  // The current session when the user comes back to change it.
  initial: AddSession | null;
  onStart: (session: AddSession) => void;
};

// The target select stores one string per option: "loose", "binder:<id>" or
// "deck:<id>".
function targetValue(target: AddTarget | undefined): string {
  return !target || target.kind === "loose" ? "loose" : `${target.kind}:${target.id}`;
}

// Turns the select value back into a target, or null when the binder or
// deck no longer exists.
function toTarget(value: string, binders: Binder[], decks: Deck[]): AddTarget | null {
  if (value === "loose") {
    return { kind: "loose" };
  }
  const [kind, id] = value.split(":");
  const list = kind === "deck" ? decks : binders;
  const found = list.find((item) => item.id === id);
  if (!found) {
    return null;
  }
  return { kind: kind === "deck" ? "deck" : "binder", id: found.id, name: found.name };
}

// `label` and `placeholder` are keys of the Binder copy form (binder
// namespace, D-075), so both forms use the same words.
const SELECT_OPTIONS = [
  { key: "acquisitionType", label: "copyForm.acquisitionType", placeholder: "copyForm.selectType", options: ACQUISITION_TYPES },
  { key: "acquisitionFormat", label: "copyForm.acquisitionFormat", placeholder: "copyForm.selectFormat", options: ACQUISITION_FORMATS },
  { key: "condition", label: "copyForm.condition", placeholder: "copyForm.selectCondition", options: CONDITIONS },
  { key: "language", label: "copyForm.language", placeholder: "copyForm.selectLanguage", options: LANGUAGES },
] as const;

// Session setup of the scanner's Add mode (D-064): where the cards go, owned
// or proxy, and copy details for every owned copy of the session. D-096: on
// the shared form kit.
export default function AddSessionSetup({ binders, decks, initial, onStart }: AddSessionSetupProps) {
  const { t } = useTranslation("scan");
  const { t: tBinder } = useTranslation("binder");
  const { t: tGlossary } = useTranslation("glossary");
  const valueLabel = useCopyValueLabel();
  const languageOptions = useLanguageOptions();
  const defaults = initial?.defaults;

  const form = useAppForm({
    defaultValues: {
      target: targetValue(initial?.target),
      type: (initial?.type ?? "owned") as AddType,
      acquisitionType: defaults?.acquisition_type ?? "",
      acquisitionFormat: defaults?.acquisition_format ?? "",
      condition: defaults?.condition ?? "",
      language: defaults?.language ?? "",
      purchasePrice: defaults?.purchase_price?.toString() ?? "",
      acquiredAt: defaults?.acquired_at?.slice(0, 10) ?? "",
      location: defaults?.location ?? "",
      notes: defaults?.notes ?? "",
    },
    onSubmit: ({ value }) => {
      const chosenTarget = toTarget(value.target, binders, decks);
      if (!chosenTarget) return;
      onStart({
        target: chosenTarget,
        // Proxies exist only in decks, so any other target means owned.
        type: value.target.startsWith("deck:") ? value.type : "owned",
        defaults: {
          acquisition_type: optionalText(value.acquisitionType),
          acquisition_format: optionalText(value.acquisitionFormat),
          condition: optionalText(value.condition),
          language: optionalText(value.language),
          purchase_price: value.purchasePrice.trim() ? Number(value.purchasePrice) : null,
          acquired_at: value.acquiredAt ? `${value.acquiredAt}T00:00:00.000Z` : null,
          location: optionalText(value.location),
          notes: optionalText(value.notes),
        },
      });
    },
  });
  // Derived, not stored: proxies exist only in decks, so any other target
  // means owned, whatever was picked before.
  const target = useStore(form.store, (state) => state.values.target);
  const type = useStore(form.store, (state) => state.values.type);
  const isDeck = target.startsWith("deck:");
  const effectiveType: AddType = isDeck ? type : "owned";

  return (
    <form.AppForm>
      <form.Form className="scan-setup">
        <form.AppField name="target">
          {(field) => (
            <field.SelectField
              label={t("setup.addTo")}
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
                    <option key={deck.id} value={`deck:${deck.id}`}>
                      {deck.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </field.SelectField>
          )}
        </form.AppField>

        <form.Field name="type">
          {(field) => (
            <fieldset className="scan-setup__types">
              <legend className="scan-setup__legend">{t("setup.cardsAre")}</legend>
              <label className="scan-setup__type">
                <input
                  type="radio"
                  name="scan-add-type"
                  value="owned"
                  checked={effectiveType === "owned"}
                  onChange={() => field.handleChange("owned")}
                />
                {t("setup.ownedCopies")}
              </label>
              <label className="scan-setup__type">
                <input
                  type="radio"
                  name="scan-add-type"
                  value="proxy"
                  checked={effectiveType === "proxy"}
                  disabled={!isDeck}
                  onChange={() => field.handleChange("proxy")}
                />
                {t("setup.proxies")} {isDeck ? "" : t("setup.decksOnly")}
              </label>
            </fieldset>
          )}
        </form.Field>

        {effectiveType === "owned" && (
          <details className="scan-setup__details">
            <summary className="scan-setup__summary">{t("setup.details")}</summary>
            <div className="scan-setup__fields">
              {SELECT_OPTIONS.map(({ key, label, placeholder, options }) => (
                <form.AppField key={key} name={key}>
                  {(field) => (
                    <field.SelectField
                      label={tBinder(label)}
                      placeholder={tBinder(placeholder)}
                      options={(key === "language" ? languageOptions : options).map((option) => ({
                        value: option,
                        label: valueLabel(option),
                      }))}
                    />
                  )}
                </form.AppField>
              ))}
              <form.AppField
                name="purchasePrice"
                validators={{
                  onChange: ({ value }) =>
                    isValidPrice(value) ? undefined : { key: "priceInvalid" as const },
                }}
              >
                {(field) => (
                  <field.NumberField
                    label={tBinder("copyForm.price")}
                    unit="EUR"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                  />
                )}
              </form.AppField>
              <form.AppField name="acquiredAt">
                {(field) => <field.DateField label={tBinder("copyForm.acquired")} />}
              </form.AppField>
              <form.AppField name="location">
                {(field) => <field.TextField label={tBinder("copyForm.location")} maxLength={200} />}
              </form.AppField>
              <form.AppField name="notes">
                {(field) => (
                  <field.TextAreaField label={tBinder("copyForm.notes")} rows={2} maxLength={2000} />
                )}
              </form.AppField>
            </div>
          </details>
        )}

        <form.SubmitButton className="page__action scan-setup__start">
          {t("setup.start")}
        </form.SubmitButton>
      </form.Form>
    </form.AppForm>
  );
}
