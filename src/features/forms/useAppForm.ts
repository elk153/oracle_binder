// D-096: the app's one form hook. Every form with a draft and a submit uses
// `useAppForm` (TanStack Form) and renders its controls with the shared
// components:
//
//   const form = useAppForm({ defaultValues, onSubmit });
//   <form.AppForm>
//     <form.Form look="soft">
//       <form.AppField name="notes">
//         {(field) => <field.TextAreaField label={t("notes")} />}
//       </form.AppField>
//       <form.SubmitButton requireChange>{t("save")}</form.SubmitButton>
//     </form.Form>
//   </form.AppForm>
//
// Rules live in plain functions next to each form (tested in tests/), and
// return a FormMessage (formMessages.ts) when a field is wrong.
import { createFormHook } from "@tanstack/react-form";
import { fieldContext, formContext } from "./formContexts.ts";
import {
  CheckboxGroupField,
  DateField,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from "./fields.tsx";
import { Form, SubmitButton } from "./formParts.tsx";

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    CheckboxGroupField,
    DateField,
    NumberField,
    SelectField,
    TextAreaField,
    TextField,
  },
  formComponents: { Form, SubmitButton },
});
