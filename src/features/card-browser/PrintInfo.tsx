import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import "../../locales/cards.ts";
import { displayLanguageName } from "../../i18n/languageNames.ts";
import { formatDate, formatEur } from "../../i18n/format.ts";
import type { CardBrowserCard } from "./types.ts";

type PrintInfoProps = {
  card: CardBrowserCard;
  /** First line: the set name in card details, the card name elsewhere. */
  title: ReactNode;
  /** Shown before the title on the same line (the selection checkbox). */
  titleAccessory?: ReactNode;
  /** Extra lines after the prices (a deck name, place counts). */
  children?: ReactNode;
};

/**
 * D-082: the text of a printing in a PrintBox: title, set / number · date ·
 * language, and the non-foil and foil price pills.
 */
export default function PrintInfo({ card, title, titleAccessory, children }: PrintInfoProps) {
  const { t, i18n } = useTranslation("cards");
  const language =
    card.lang && card.lang !== "en" ? displayLanguageName(card.lang, i18n.language) : undefined;

  return (
    <>
      <div className="print-info__title-row">
        {titleAccessory}
        <h3 className="print-info__title">{title}</h3>
      </div>
      <p className="print-info__meta">
        {card.set?.toUpperCase() ?? "—"} / {card.collector_number ?? "—"}
        {card.released_at ? ` · ${formatDate(card.released_at, i18n.language)}` : ""}
        {language ? ` · ${language}` : ""}
      </p>
      <div className="print-info__prices">
        <span className="print-info__price">
          {t("details.nonFoil", { price: formatEur(card.prices?.eur, i18n.language) ?? "—" })}
        </span>
        <span className="print-info__price print-info__price--foil">
          {t("details.foil", { price: formatEur(card.prices?.eur_foil, i18n.language) ?? "—" })}
        </span>
      </div>
      {children}
    </>
  );
}
