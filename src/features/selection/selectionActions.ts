import i18n from "i18next";
import { createUndoWindow, isUndoneError, type UndoWindow } from "../undoWindow.ts";
import type { NotifyApi } from "../notifications/NotificationContext.ts";

// Shared by the Binder and Decks selection bars (D-079). Not a component, so
// the texts come from i18n.t directly (D-075), in the current language.

export const DISPOSAL_STATUSES = [
  { value: "sold" },
  { value: "lost" },
  { value: "given_away" },
] as const;
export type DisposalStatus = (typeof DISPOSAL_STATUSES)[number]["value"];

/** "Sold", "Vendu", … (common `status.*`). */
export function disposalLabel(status: DisposalStatus): string {
  return i18n.t(`status.${status}`);
}

/** "1 copy", "3 cards", … in the current language (common `count.*`). */
export function countText(count: number, unit: "copies" | "cards") {
  return i18n.t(`count.${unit}`, { count });
}

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : i18n.t("errors.requestFailed");
}

/**
 * Runs an action with an 8-second undo buffer: the stack shows `text` with
 * Undo, the action waits for the window before its request, and Undo cancels
 * it. An undone action is not an error; a real failure adds an error notice
 * that stays until dismissed (D-080).
 */
export async function runUndoable(
  notify: Pick<NotifyApi, "undoable" | "error">,
  text: string,
  failure: string,
  run: (undoWindow: UndoWindow) => Promise<unknown>,
) {
  const undoWindow = createUndoWindow();
  notify.undoable(text, undoWindow);
  try {
    await run(undoWindow);
  } catch (error) {
    if (isUndoneError(error)) return;
    notify.error(i18n.t("errors.withMessage", { failure, message: errorText(error) }));
  }
}
