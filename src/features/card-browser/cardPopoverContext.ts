import { createContext, type PointerEvent } from "react";

/**
 * D-096: where the card popovers are portaled. The card details overlay
 * provides its own element, so a popover opened there stays inside it (its
 * focus trap and stacking); elsewhere it is `null` and they go to <body>.
 */
export const CardPopoverContainerContext = createContext<HTMLElement | null>(null);

type SwipeHandlers = {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
};

/** What `CardPopoverHeader` needs from the popover it is in. */
export type CardPopoverFrame = {
  /** Id of the title, which names the popover. */
  titleId: string;
  /** Swipe-down handlers of the phone bottom sheet. */
  swipe: SwipeHandlers;
};

export const CardPopoverFrameContext = createContext<CardPopoverFrame | null>(null);
