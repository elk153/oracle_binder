// D-096: the React contexts of the form kit: the TanStack form and field a
// component is rendered in (see useAppForm.ts), and the form's look.
import { createContext } from "react";
import { createFormHookContexts } from "@tanstack/react-form";

export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

/**
 * "plain": search and scanner forms; "soft": Binder and deck forms, popovers
 * and dialogs; "page": forms placed in a page toolbar (Decks page).
 */
export type FormLook = "plain" | "soft" | "page";

/** Set by `form.Form`; the field components take their classes from it. */
export const FormLookContext = createContext<FormLook>("plain");
