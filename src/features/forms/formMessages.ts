// D-096: what a validator returns when a field is wrong. Messages are keys of
// the "forms" namespace with exactly the values their text needs, translated
// when shown (FieldMessage), so they follow a language change. `forValue`
// marks a message that only applies while the field still holds that value
// (for example an unknown set checked on blur): it disappears as soon as the
// person types something else.

export type FormMessage = (
  | { key: "nameRequired" }
  | { key: "priceInvalid" }
  | { key: "deckNeedsOwned" }
  | { key: "deckRequired" }
  | { key: "copyRequired" }
  | { key: "unknownSet"; set: string }
) & { forValue?: unknown };

export type FormMessageKey = FormMessage["key"];

export function isFormMessage(value: unknown): value is FormMessage {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { key?: unknown }).key === "string"
  );
}

/** The first message that still applies to the field's current value. */
export function currentMessage(
  errors: readonly unknown[],
  value: unknown,
): FormMessage | undefined {
  return errors
    .filter(isFormMessage)
    .find((message) => message.forValue === undefined || message.forValue === value);
}
