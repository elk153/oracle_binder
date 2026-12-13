// D-096: the copy form's values and rules, kept free of React so they can be
// tested. BinderCopyForm (TanStack Form) holds a CopyDraft while the person
// edits and turns it into CopyFormValues on Save.
import { optionalText } from "./copyOptions.ts";
import type { BinderCopy, BinderCopyUpdate } from "./useBinderCopies.ts";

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

/** What the fields show: every value is the text of its input. */
export type CopyDraft = {
  /** "loose", "binder:<id>" or "deck:<id>". */
  storageLocation: string;
  status: string;
  acquisitionType: string;
  acquisitionFormat: string;
  condition: string;
  finish: string;
  language: string;
  purchasePrice: string;
  /** yyyy-mm-dd, as a date input gives it. */
  acquiredAt: string;
  location: string;
  notes: string;
};

export function toCopyDraft(
  initialCopy?: BinderCopy,
  initialDeckId?: string,
  initialLanguage?: string | null,
): CopyDraft {
  return {
    storageLocation: initialDeckId
      ? `deck:${initialDeckId}`
      : initialCopy?.binder_id
        ? `binder:${initialCopy.binder_id}`
        : "loose",
    status: initialCopy?.status ?? "owned",
    acquisitionType: initialCopy?.acquisition_type ?? "",
    acquisitionFormat: initialCopy?.acquisition_format ?? "",
    condition: initialCopy?.condition ?? "",
    finish: initialCopy?.finish ?? "",
    language: initialCopy?.language ?? initialLanguage ?? "",
    purchasePrice: initialCopy?.purchase_price?.toString() ?? "",
    acquiredAt: initialCopy?.acquired_at ? initialCopy.acquired_at.slice(0, 10) : "",
    location: initialCopy?.location ?? "",
    notes: initialCopy?.notes ?? "",
  };
}

/** Empty is allowed (no price); otherwise a finite number of 0 or more. */
export function isValidPrice(value: string): boolean {
  if (!value.trim()) return true;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0;
}

/** Only owned copies can be stored in a deck (the database refuses others). */
export function isValidStorage(storageLocation: string, status: string): boolean {
  return !storageLocation.startsWith("deck:") || status === "owned";
}

export function toCopyValues(draft: CopyDraft): CopyFormValues {
  const [destinationType, destinationId] = draft.storageLocation.split(":");
  return {
    binder_id: destinationType === "binder" ? destinationId || null : null,
    deck_id: destinationType === "deck" ? destinationId || null : null,
    status: draft.status,
    acquisition_type: optionalText(draft.acquisitionType),
    acquisition_format: optionalText(draft.acquisitionFormat),
    condition: optionalText(draft.condition),
    finish: optionalText(draft.finish),
    language: optionalText(draft.language),
    purchase_price: draft.purchasePrice.trim() ? Number(draft.purchasePrice) : null,
    acquired_at: draft.acquiredAt ? `${draft.acquiredAt}T00:00:00.000Z` : null,
    location: optionalText(draft.location),
    notes: optionalText(draft.notes),
  };
}
