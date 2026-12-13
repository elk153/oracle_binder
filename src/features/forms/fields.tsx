// D-096: the shared field components of the form kit. Each one reads its
// TanStack field from context (rendered inside `form.AppField`), shows its
// label above the control and its message below it, and takes its look from
// the enclosing `form.Form` (FormLookContext).
import {
  useContext,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { useTranslation } from "react-i18next";
import "../../locales/forms.ts";
import { FormLookContext, useFieldContext, type FormLook } from "./formContexts.ts";
import { currentMessage, type FormMessage } from "./formMessages.ts";

/** The classes of a field's label and control, per look (forms.css, layout.css). */
const LOOK_CLASSES: Record<FormLook, { label: string; control: string }> = {
  plain: { label: "field", control: "field__input" },
  soft: { label: "field field--soft", control: "field__input field__input--soft" },
  page: { label: "page__label", control: "page__control" },
};

/** The field, its classes and the accessibility links to its message. */
function useFieldParts<TValue>() {
  const field = useFieldContext<TValue>();
  const look = useContext(FormLookContext);
  const messageId = useId();
  const message = currentMessage(field.state.meta.errors, field.state.value);
  return {
    field,
    message,
    messageId,
    labelClass: LOOK_CLASSES[look].label,
    controlClass: LOOK_CLASSES[look].control,
    controlProps: {
      onBlur: field.handleBlur,
      "aria-invalid": message ? true : undefined,
      "aria-describedby": message ? messageId : undefined,
    },
  };
}

function classes(...names: (string | false | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}

export function FieldMessage({ id, message }: { id: string; message: FormMessage }) {
  const { t } = useTranslation("forms");
  let text: string;
  switch (message.key) {
    case "unknownSet":
      text = t("errors.unknownSet", { set: message.set });
      break;
    default:
      text = t(`errors.${message.key}`);
  }
  return (
    <span id={id} className="form-field__message" role="alert">
      {text}
    </span>
  );
}

type LabelProps = {
  label: ReactNode;
  /** Extra classes on the label that wraps the control. */
  className?: string;
};

type InputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "onBlur" | "type" | "className"
> & {
  controlClassName?: string;
  /** React 19 passes `ref` as a prop: it reaches the <input>. */
  ref?: Ref<HTMLInputElement>;
};

function InputField({
  type,
  label,
  className,
  controlClassName,
  children,
  ...inputProps
}: LabelProps & InputProps & { type: string; children?: ReactNode }) {
  const { field, message, messageId, labelClass, controlClass, controlProps } =
    useFieldParts<string>();
  return (
    <label className={classes(labelClass, className)}>
      {label}
      <input
        {...inputProps}
        {...controlProps}
        type={type}
        className={classes(controlClass, controlClassName)}
        value={field.state.value}
        onChange={(event) => field.handleChange(event.currentTarget.value)}
      />
      {children}
      {message && <FieldMessage id={messageId} message={message} />}
    </label>
  );
}

export function TextField(props: LabelProps & InputProps & { type?: "text" | "search" }) {
  return <InputField {...props} type={props.type ?? "text"} />;
}

/** A number kept as its input text ("" when empty); `unit` is shown after it. */
export function NumberField({
  unit,
  ...props
}: LabelProps & InputProps & { unit?: string }) {
  if (!unit) return <InputField {...props} type="number" />;
  return <NumberWithUnit unit={unit} {...props} />;
}

function NumberWithUnit({
  unit,
  label,
  className,
  controlClassName,
  ...inputProps
}: LabelProps & InputProps & { unit: string }) {
  const { field, message, messageId, labelClass, controlClass, controlProps } =
    useFieldParts<string>();
  return (
    <label className={classes(labelClass, className)}>
      {label}
      <span className="form-field__with-unit">
        <input
          {...inputProps}
          {...controlProps}
          type="number"
          className={classes(controlClass, "form-field__unit-input", controlClassName)}
          value={field.state.value}
          onChange={(event) => field.handleChange(event.currentTarget.value)}
        />
        <span className="form-field__unit" aria-hidden="true">
          {unit}
        </span>
      </span>
      {message && <FieldMessage id={messageId} message={message} />}
    </label>
  );
}

/** A date kept as yyyy-mm-dd ("" when empty), as the date input gives it. */
export function DateField(props: LabelProps & InputProps) {
  return <InputField {...props} type="date" />;
}

export function TextAreaField({
  label,
  className,
  controlClassName,
  ...textareaProps
}: LabelProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange" | "onBlur" | "className"> & {
    controlClassName?: string;
  }) {
  const { field, message, messageId, labelClass, controlClass, controlProps } =
    useFieldParts<string>();
  return (
    <label className={classes(labelClass, className)}>
      {label}
      <textarea
        {...textareaProps}
        {...controlProps}
        className={classes(controlClass, controlClassName)}
        value={field.state.value}
        onChange={(event) => field.handleChange(event.currentTarget.value)}
      />
      {message && <FieldMessage id={messageId} message={message} />}
    </label>
  );
}

export type SelectOption<TValue extends string = string> = {
  value: TValue;
  label: ReactNode;
  disabled?: boolean;
};

type SelectFieldProps<TValue extends string> = LabelProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange" | "onBlur" | "className"> & {
    controlClassName?: string;
    /** First option, with the value "" (nothing chosen). */
    placeholder?: string;
    options?: readonly SelectOption<TValue>[];
    /** Extra options after `options`, for example <optgroup>s. */
    children?: ReactNode;
    /** Shows a stored value that is not in `options` (an older value). */
    currentLabel?: (value: string) => ReactNode;
    /** Turns the chosen text into the field's type; undefined ignores it. */
    parse?: (value: string) => TValue | undefined;
  };

export function SelectField<TValue extends string = string>({
  label,
  className,
  controlClassName,
  placeholder,
  options = [],
  children,
  currentLabel,
  parse,
  ...selectProps
}: SelectFieldProps<TValue>) {
  const { field, message, messageId, labelClass, controlClass, controlProps } =
    useFieldParts<TValue>();
  const value = field.state.value;
  const showCurrent =
    currentLabel !== undefined && value !== "" && !options.some((option) => option.value === value);
  return (
    <label className={classes(labelClass, className)}>
      {label}
      <select
        {...selectProps}
        {...controlProps}
        className={classes(controlClass, controlClassName)}
        value={value}
        onChange={(event) => {
          const raw = event.currentTarget.value;
          // Without `parse` the field holds plain strings (TValue = string).
          const next = parse ? parse(raw) : (raw as TValue);
          if (next !== undefined) field.handleChange(next);
        }}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
        {showCurrent && <option value={value}>{currentLabel(value)}</option>}
        {children}
      </select>
      {message && <FieldMessage id={messageId} message={message} />}
    </label>
  );
}

/** Checkboxes for a list value: each box adds or removes its value. */
export function CheckboxGroupField<TValue extends string>({
  options,
  className,
  optionClassName,
}: {
  options: readonly SelectOption<TValue>[];
  className?: string;
  optionClassName?: string;
}) {
  const field = useFieldContext<TValue[]>();
  const selected = field.state.value;
  return (
    <div className={className}>
      {options.map((option) => (
        <label key={option.value} className={optionClassName}>
          <input
            type="checkbox"
            checked={selected.includes(option.value)}
            disabled={option.disabled}
            onChange={() =>
              field.handleChange(
                selected.includes(option.value)
                  ? selected.filter((value) => value !== option.value)
                  : [...selected, option.value],
              )
            }
            onBlur={field.handleBlur}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
