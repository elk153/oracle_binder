// D-096: the form-level components of the form kit, rendered inside
// `form.AppForm`: the <form> element and its submit button.
import type { FormHTMLAttributes, ReactNode } from "react";
import { useStore } from "@tanstack/react-form";
import { FormLookContext, useFormContext, type FormLook } from "./formContexts.ts";

/**
 * The <form> element. Submitting runs the form's validators and its
 * `onSubmit`; the browser's own checks (required, min, maxLength) run first.
 */
export function Form({
  look = "plain",
  children,
  ...formProps
}: Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit"> & {
  look?: FormLook;
  children: ReactNode;
}) {
  const form = useFormContext();
  return (
    <FormLookContext.Provider value={look}>
      <form
        {...formProps}
        onSubmit={(event) => {
          event.preventDefault();
          // A form inside a popover must not submit a form around it.
          event.stopPropagation();
          void form.handleSubmit();
        }}
      >
        {children}
      </form>
    </FormLookContext.Provider>
  );
}

/**
 * The submit button. It stays usable while a field is invalid: submitting
 * runs every check and shows the messages (a disabled default button would
 * also block submitting with Enter). It is off while saving (`isBusy`, or an
 * async `onSubmit` still running: aria-busy, progress pointer, `busyLabel`),
 * and with `requireChange` until a field differs from its starting value.
 */
export function SubmitButton({
  children,
  busyLabel,
  isBusy = false,
  requireChange = false,
  className,
}: {
  children: ReactNode;
  busyLabel?: ReactNode;
  isBusy?: boolean;
  requireChange?: boolean;
  className?: string;
}) {
  const form = useFormContext();
  const isUnchanged = useStore(form.store, (state) => state.isDefaultValue);
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const busy = isBusy || isSubmitting;
  return (
    <button
      type="submit"
      className={className}
      disabled={busy || (requireChange && isUnchanged)}
      aria-busy={busy || undefined}
    >
      {busy && busyLabel !== undefined ? busyLabel : children}
    </button>
  );
}
