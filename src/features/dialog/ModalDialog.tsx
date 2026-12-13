import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import useSheetSwipe from "./useSheetSwipe.ts";
import "./ModalDialog.css";

type ModalDialogProps = {
  /** Extra classes of the dialog box: its width and content styles. */
  className?: string;
  title: ReactNode;
  /** A line under the title (for example the printing of a card). */
  subtitle?: ReactNode;
  /** Accessible name of the × button. */
  closeLabel: string;
  onClose: () => void;
  /** False while saving: Escape, the backdrop, the swipe and × do nothing. */
  canClose?: boolean;
  /** Focused on open; otherwise the × button. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** The dialog's content, in a body that scrolls when it is too tall. */
  children: ReactNode;
};

/**
 * D-095 and D-096: every pop-up of the app. A native `<dialog>` opened with
 * `showModal()`: the browser keeps focus inside, makes the rest of the page
 * inert and shows it above every other layer (also the card details
 * overlay). It always fits the window: the header stays, the body scrolls.
 * On a phone (640 px wide or less, ModalDialog.css) it is a bottom sheet
 * that can be swiped down. React decides when it closes: Escape, a click on
 * the backdrop, the swipe and × call `onClose`; unmounting closes it and
 * gives focus back to the element that opened it.
 */
export default function ModalDialog({
  className,
  title,
  subtitle,
  closeLabel,
  onClose,
  canClose = true,
  initialFocusRef,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const latest = useRef({ onClose, canClose });
  const swipe = useSheetSwipe(dialogRef, { canClose, onDismiss: onClose });

  useLayoutEffect(() => {
    latest.current = { onClose, canClose };
  });

  // Layout effect: open before the first paint, so it never shows in place.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement;
    let unmounting = false;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      if (latest.current.canClose) latest.current.onClose();
    };
    // The browser may still close it (a repeated Escape without a user
    // gesture skips `cancel`); keep it open while it cannot close.
    // `close` is queued, not sent at once: in development StrictMode runs
    // this effect twice, and the first run's close() arrives after the
    // second showModal(). An open dialog means the event is stale.
    const handleClose = () => {
      if (unmounting || dialog.open) return;
      if (latest.current.canClose) latest.current.onClose();
      else dialog.showModal();
    };

    // Escape belongs to this dialog. A card popover it was opened from
    // (Radix) listens on document in the capture phase and would close
    // itself, and this dialog with it; the card details overlay listens on
    // window. Stopped here, before both; the browser still sends `cancel`.
    const keepEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || !dialog.open) return;
      if (event.target instanceof Node && dialog.contains(event.target)) event.stopPropagation();
    };

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("close", handleClose);
    window.addEventListener("keydown", keepEscape, true);
    if (!dialog.open) dialog.showModal();

    return () => {
      unmounting = true;
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("close", handleClose);
      window.removeEventListener("keydown", keepEscape, true);
      if (dialog.open) dialog.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  useEffect(() => {
    const target = initialFocusRef?.current ?? closeRef.current;
    target?.focus();
    if (target instanceof HTMLInputElement) target.select();
  }, [initialFocusRef]);

  // A click on the backdrop lands on the <dialog> itself, outside its box.
  const handleMouseDown = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget || !canClose) return;
    const box = event.currentTarget.getBoundingClientRect();
    const inside =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (inside) return;
    // Else the mousedown moves focus to the page after focus went back.
    event.preventDefault();
    onClose();
  };

  // The card details overlay traps Tab on window; the browser already keeps
  // focus in this dialog.
  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Tab") event.stopPropagation();
  };

  return (
    <dialog
      ref={dialogRef}
      className={className ? `modal-dialog ${className}` : "modal-dialog"}
      aria-labelledby={titleId}
      onMouseDown={handleMouseDown}
      onKeyDown={handleKeyDown}
    >
      <div className="modal-dialog__grip" aria-hidden="true" {...swipe} />
      <header className="modal-dialog__header" {...swipe}>
        <div className="modal-dialog__heading">
          <h2 id={titleId} className="modal-dialog__title">
            {title}
          </h2>
          {subtitle && <p className="modal-dialog__subtitle">{subtitle}</p>}
        </div>
        <button
          ref={closeRef}
          type="button"
          className="modal-dialog__close"
          aria-label={closeLabel}
          onClick={onClose}
          disabled={!canClose}
        >
          ×
        </button>
      </header>
      <div className="modal-dialog__body">{children}</div>
    </dialog>
  );
}
