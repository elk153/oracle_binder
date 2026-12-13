import * as Popover from "@radix-ui/react-popover";
import { useContext, useEffect, useId, useRef, type ReactElement, type ReactNode } from "react";
import useSheetSwipe, { SHEET_WIDTH } from "../dialog/useSheetSwipe.ts";
import { useIsWindowAtMost } from "./useWindowWidth.ts";
import { CardPopoverContainerContext, CardPopoverFrameContext } from "./cardPopoverContext.ts";
import "./CardPopover.css";

type CardPopoverProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The button that opens it (a card tile action). */
  trigger: ReactElement;
  /** The popover's content; starts with a `CardPopoverHeader`. */
  children: ReactNode;
};

/** The bottom edge of the window, where the phone sheet is anchored. */
const BOTTOM_EDGE = {
  current: {
    getBoundingClientRect: () => {
      const { clientWidth, clientHeight } = document.documentElement;
      return DOMRect.fromRect({ x: 0, y: clientHeight, width: clientWidth, height: 0 });
    },
  },
};

/**
 * D-096: a card tile's popover (Binder copies, deck entries) on Radix
 * Popover. Next to its button on a wide screen: left of it, or right when
 * there is no room, moved up or down to fit the window, hidden while the
 * button is scrolled away. On a phone (640 px wide or less) it is a
 * full-width sheet on the bottom edge, swiped down to close. It is not
 * modal, so the notification stack (Undo) stays usable. A click outside,
 * focus leaving it or Escape closes it; focus goes into it on open and back
 * to the button on close. A pop-up opened from it keeps Escape for itself
 * (ModalDialog).
 */
export default function CardPopover({ open, onOpenChange, trigger, children }: CardPopoverProps) {
  const container = useContext(CardPopoverContainerContext);
  const isSheet = useIsWindowAtMost(SHEET_WIDTH);
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const swipe = useSheetSwipe(sheetRef, {
    canClose: true,
    onDismiss: () => onOpenChange(false),
    draggingClass: "card-popover--dragging",
  });

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      {isSheet && <Popover.Anchor virtualRef={BOTTOM_EDGE} />}
      <Popover.Portal container={container ?? undefined}>
        <Popover.Content
          ref={sheetRef}
          className={isSheet ? "card-popover card-popover--sheet" : "card-popover"}
          aria-labelledby={titleId}
          {...(isSheet
            ? { side: "top", align: "start", avoidCollisions: false }
            : { side: "left", align: "start", collisionPadding: 12, hideWhenDetached: true })}
        >
          {isSheet && <div className="card-popover__grip" aria-hidden="true" {...swipe} />}
          <CardPopoverFrameContext value={{ titleId, swipe }}>{children}</CardPopoverFrameContext>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

type CardPopoverHeaderProps = {
  title: ReactNode;
  /** A count or status next to the title. */
  meta: ReactNode;
  closeLabel: string;
  onClose: () => void;
};

/** The header of a card popover: names it and, on a phone, takes the swipe. */
export function CardPopoverHeader({ title, meta, closeLabel, onClose }: CardPopoverHeaderProps) {
  const frame = useContext(CardPopoverFrameContext);
  const closeRef = useRef<HTMLButtonElement>(null);
  // D-097: the contents load on the first open, after Radix moved focus into
  // the still empty popover; the × then takes it, as it would have at once.
  useEffect(() => {
    const close = closeRef.current;
    if (close && document.activeElement === close.closest(".card-popover")) close.focus();
  }, []);
  return (
    <header className="binder-copy-popover__header" {...frame?.swipe}>
      <span id={frame?.titleId} className="binder-copy-popover__heading">
        <strong className="binder-copy-popover__title">{title}</strong>{" "}
        <span className="binder-copy-popover__meta">{meta}</span>
      </span>
      <button
        ref={closeRef}
        type="button"
        className="binder-copy-popover__close"
        aria-label={closeLabel}
        onClick={onClose}
      >
        ×
      </button>
    </header>
  );
}
