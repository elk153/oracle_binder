import { useRef, type PointerEvent, type RefObject } from "react";

/** Same width as the sheet rule in ModalDialog.css. */
export const SHEET_QUERY = "(max-width: 640px)";

/** A drag past this share of the sheet's height closes it… */
const DISMISS_SHARE = 0.25;
/** …and so does a quick flick down (px per ms). */
const DISMISS_SPEED = 0.6;

/** True when a finished drag should close the sheet. */
export function shouldDismiss(distance: number, sheetHeight: number, durationMs: number): boolean {
  const speed = distance / Math.max(1, durationMs);
  return distance > sheetHeight * DISMISS_SHARE || speed > DISMISS_SPEED;
}

type Drag = { pointerId: number; startY: number; startTime: number; distance: number };

/**
 * D-096: swipe a bottom sheet down to close it. Returns pointer handlers for
 * the parts the person drags (the grip and the header); they do nothing
 * above the phone width, on a control (× button) or while `canClose` is
 * false. The sheet follows the finger and springs back on a short drag.
 */
export default function useSheetSwipe(
  sheetRef: RefObject<HTMLElement | null>,
  { canClose, onDismiss }: { canClose: boolean; onDismiss: () => void },
) {
  const drag = useRef<Drag | null>(null);

  const moveSheet = (distance: number | null) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.style.transform = distance === null ? "" : `translateY(${distance}px)`;
    sheet.classList.toggle("modal-dialog--dragging", distance !== null);
  };

  const finish = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    const height = sheetRef.current?.offsetHeight ?? Infinity;
    moveSheet(null);
    if (
      event.type === "pointerup" &&
      shouldDismiss(current.distance, height, event.timeStamp - current.startTime)
    ) {
      onDismiss();
    }
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (!canClose || event.button !== 0) return;
      if (!window.matchMedia(SHEET_QUERY).matches) return;
      if (event.target instanceof Element && event.target.closest("button, a, input, select, textarea")) {
        return;
      }
      drag.current = {
        pointerId: event.pointerId,
        startY: event.clientY,
        startTime: event.timeStamp,
        distance: 0,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      current.distance = Math.max(0, event.clientY - current.startY);
      moveSheet(current.distance);
    },
    onPointerUp: finish,
    onPointerCancel: finish,
  };
}
