import {
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import "./ModalDialog.css";

type ModalDialogProps = {
  /** Classes of the dialog box (for example `binder-dialog`). */
  className: string;
  /** Id of the element that names the dialog. */
  labelledBy: string;
  onClose: () => void;
  /** False while saving: Escape and a backdrop click do nothing. */
  canClose?: boolean;
  /** Focused on open; otherwise the browser focuses the first control. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
};

/**
 * D-095: a modal on the native `<dialog>` with `showModal()`. The browser
 * keeps focus inside, makes the rest of the page inert and shows it above
 * every other layer (also the card details overlay). React decides when it
 * closes: Escape and a click on the backdrop call `onClose`, and unmounting
 * closes it and gives focus back to the element that opened it.
 */
export default function ModalDialog({
  className,
  labelledBy,
  onClose,
  canClose = true,
  initialFocusRef,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const latest = useRef({ onClose, canClose });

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

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("close", handleClose);
    if (!dialog.open) dialog.showModal();

    return () => {
      unmounting = true;
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("close", handleClose);
      if (dialog.open) dialog.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  useEffect(() => {
    const target = initialFocusRef?.current;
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

  // The card details overlay listens for Escape and Tab on window; a dialog
  // opened above it keeps those keys to itself.
  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape" || event.key === "Tab") event.stopPropagation();
  };

  return (
    <dialog
      ref={dialogRef}
      className={`modal-dialog ${className}`}
      aria-labelledby={labelledBy}
      onMouseDown={handleMouseDown}
      onKeyDown={handleKeyDown}
    >
      {children}
    </dialog>
  );
}
