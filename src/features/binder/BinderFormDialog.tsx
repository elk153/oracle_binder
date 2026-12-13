import { useTranslation } from "react-i18next";
import "../../locales/binder.ts";
import { useId, useRef, useState, type FormEvent } from "react";
import ModalDialog from "../dialog/ModalDialog.tsx";
import {
  BINDER_COLORS,
  DEFAULT_BINDER_COLOR,
  coverColorOrDefault,
  type BinderColorOption,
} from "./binderColors.ts";
import type { BinderValues } from "./useBinders.ts";
import "./Binder.css";
import "./BinderFormDialog.css";

type BinderFormDialogProps = {
  mode: "create" | "modify";
  /** The binder being modified. Leave out when creating. */
  initialValues?: BinderValues;
  /** Rejects with a readable Error on failure; the dialog then shows it. */
  onSave: (values: BinderValues) => Promise<void>;
  onClose: () => void;
  isSaving: boolean;
};

/**
 * D-056: one dialog for "Create binder" and "Modify". The form keeps a local
 * draft (name and color); only `onSave` talks to the database.
 */
export default function BinderFormDialog({
  mode,
  initialValues,
  onSave,
  onClose,
  isSaving,
}: BinderFormDialogProps) {
  const initialName = initialValues?.name ?? "";
  const initialColor = initialValues
    ? coverColorOrDefault(initialValues.color)
    : DEFAULT_BINDER_COLOR;
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const { t, i18n } = useTranslation("binder");
  const { t: tCommon } = useTranslation();
  // Palette names are translated; "Current" marks a color no longer in it.
  const colorName = (name: string) => {
    const key = `colors.${name}`;
    return i18n.exists(key, { ns: "binder" }) ? t(key as "colors.Navy") : t("dialog.current");
  };
  const titleId = useId();
  const colorGroupName = useId();

  // A color that is not in today's palette (for example after a palette
  // change) stays selectable as an extra "Current" swatch.
  const options: readonly BinderColorOption[] = BINDER_COLORS.some(
    (option) => option.value === initialColor,
  )
    ? BINDER_COLORS
    : [...BINDER_COLORS, { name: "Current", value: initialColor }];

  const trimmedName = name.trim();
  const isUnchanged =
    mode === "modify" &&
    trimmedName === initialName.trim() &&
    color === initialColor;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmedName || isSaving) return;
    setError(null);
    try {
      await onSave({ name: trimmedName, color });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : tCommon("errors.requestFailed"),
      );
    }
  }

  return (
    // The name field gets focus (and its text selected) on open.
    <ModalDialog
      className="binder-dialog binder-dialog--form"
      labelledBy={titleId}
      onClose={onClose}
      canClose={!isSaving}
      initialFocusRef={nameRef}
    >
      <header className="binder-dialog__header">
        <h2 id={titleId} className="binder-dialog__title">
          {mode === "create" ? t("dialog.create") : t("dialog.modify")}
        </h2>
        <button
          type="button"
          className="binder-dialog__close"
          aria-label={t("dialog.close")}
          onClick={onClose}
          disabled={isSaving}
        >
          ×
        </button>
      </header>

      <form
        className="binder-fields binder-form"
        onSubmit={(event) => void submit(event)}
      >
        <label className="field field--soft">
          {t("dialog.name")}
          <input
            className="field__input field__input--soft"
            ref={nameRef}
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            maxLength={100}
            required
          />
        </label>

        <fieldset className="binder-form__colors">
          <legend className="binder-form__legend">{t("dialog.coverColor")}</legend>
          {options.map((option) => (
            <label key={option.value} className="binder-form__swatch">
              <input
                type="radio"
                className="binder-form__radio"
                name={colorGroupName}
                value={option.value}
                checked={color === option.value}
                onChange={() => setColor(option.value)}
              />
              <span
                className="binder-form__chip"
                style={{ backgroundColor: option.value }}
                aria-hidden="true"
              />
              <span className="binder-form__swatch-name">{colorName(option.name)}</span>
            </label>
          ))}
        </fieldset>

        {error && (
          <p className="binder-form__error" role="alert">
            {error}
          </p>
        )}

        <div className="binder-actions">
          <button
            type="submit"
            className="binder-button binder-button--primary"
            disabled={!trimmedName || isSaving || isUnchanged}
            aria-busy={isSaving || undefined}
          >
            {isSaving
              ? tCommon("actions.saving")
              : mode === "create"
                ? t("dialog.create")
                : t("dialog.save")}
          </button>
          <button type="button" className="binder-button" onClick={onClose} disabled={isSaving}>
            {tCommon("actions.cancel")}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
