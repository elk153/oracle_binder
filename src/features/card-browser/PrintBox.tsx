import type { ReactNode } from "react";
import "./PrintBox.css";

export type PrintBoxKind = "normal" | "proxy" | "virtual";

type PrintBoxProps = {
  /** The text shown above the print (D-082: text is always above). */
  text: ReactNode;
  /** The print: a card tile or a cover. */
  children: ReactNode;
  /** Shown below the print, inside the frame (the covers' buttons). */
  footer?: ReactNode;
  /** proxy: dashed accent frame and hatch; virtual: dashed muted frame and hatch. */
  kind?: PrintBoxKind;
  className?: string;
};

/**
 * D-082: the one framed box for card details printings, Binder and deck
 * covers, card copies, Favorites and printing search results. The text area
 * has the same height in every box of a context, so the prints line up across
 * a row: a context sets `--print-box-text-height` on its grid.
 */
export default function PrintBox({
  text,
  children,
  footer,
  kind = "normal",
  className,
}: PrintBoxProps) {
  return (
    <article
      className={`print-box${kind === "normal" ? "" : ` print-box--${kind}`}${className ? ` ${className}` : ""}`}
    >
      <div className="print-box__text">{text}</div>
      {children}
      {footer && <div className="print-box__footer">{footer}</div>}
    </article>
  );
}
