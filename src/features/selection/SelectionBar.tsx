import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import "./Selection.css";

/**
 * The most ids one bulk action may send (D-085). The bulk RPCs
 * (delete_binder_copies, dispose_binder_copies, remove_deck_entries,
 * delete_deck_entries) refuse more, so the bar hides its actions above this.
 * Change it only together with a migration that changes those functions.
 */
export const MAX_BULK_IDS = 500;

type SelectionBarProps = {
  /** How many items are selected. */
  count: number;
  /** What is selected, read out with the count, e.g. "3 cards (5 copies)". */
  summary: string;
  /** How many items are shown, for the "Select all shown" button. */
  shownCount: number;
  /**
   * How many ids the page's actions would send, when that differs from
   * `count` (Binder selects cards but acts on their copies). Defaults to
   * `count`.
   */
  actionCount?: number;
  onSelectAll: () => void;
  onClear: () => void;
  /** The page's own actions; shown only while something is selected. */
  children: ReactNode;
};

/**
 * Shared bar above a card grid for bulk actions (D-079). Without a selection
 * it only offers "Select all shown"; with one it shows the summary, Clear and
 * the page's actions. Binder and Decks pass their own actions as children.
 * Above MAX_BULK_IDS the actions are replaced by a message (D-085).
 */
export default function SelectionBar({
  count,
  summary,
  shownCount,
  actionCount = count,
  onSelectAll,
  onClear,
  children,
}: SelectionBarProps) {
  const { t } = useTranslation();
  if (shownCount === 0) return null;
  return (
    <div className="page__toolbar selection-bar" role="toolbar" aria-label={t("selection.label")}>
      {count > 0 && (
        <span className="selection-bar__summary" aria-live="polite">
          {t("selection.selected", { summary })}
        </span>
      )}
      <button
        type="button"
        className="page__control page__button"
        onClick={onSelectAll}
        disabled={count === shownCount}
      >
        {t("selection.selectAllShown")}
      </button>
      {count > 0 && (
        <>
          <button type="button" className="page__control page__button" onClick={onClear}>
            {t("selection.clear")}
          </button>
          {actionCount > MAX_BULK_IDS ? (
            <span className="selection-bar__limit" role="status">
              {t("selection.tooMany", { max: MAX_BULK_IDS })}
            </span>
          ) : (
            children
          )}
        </>
      )}
    </div>
  );
}
