import type { ReactNode } from "react";
import { useAppForm } from "../forms/useAppForm.ts";
import type { FormLook } from "../forms/formContexts.ts";

/**
 * D-096: the "new deck" name form, shared by the Decks page and the deck
 * popover of a card. `onCreate` gets the trimmed name and resolves true when
 * the deck was created; the field is then emptied.
 */
export default function NewDeckForm({
  look,
  className,
  label,
  submitLabel,
  submitClassName,
  isBusy,
  onCreate,
}: {
  look: FormLook;
  className: string;
  label: ReactNode;
  submitLabel: ReactNode;
  submitClassName: string;
  isBusy: boolean;
  onCreate: (name: string) => Promise<boolean>;
}) {
  const form = useAppForm({
    defaultValues: { name: "" },
    onSubmit: async ({ value, formApi }) => {
      if (await onCreate(value.name.trim())) formApi.reset();
    },
  });
  return (
    <form.AppForm>
      <form.Form look={look} className={className}>
        <form.AppField
          name="name"
          validators={{
            onSubmit: ({ value }) => (value.trim() ? undefined : { key: "nameRequired" as const }),
          }}
        >
          {(field) => <field.TextField label={label} maxLength={100} required />}
        </form.AppField>
        <form.SubmitButton className={submitClassName} isBusy={isBusy}>
          {submitLabel}
        </form.SubmitButton>
      </form.Form>
    </form.AppForm>
  );
}
