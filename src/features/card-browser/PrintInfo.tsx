import { lazy, Suspense, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import "../../locales/cards.ts";
import { displayLanguageName } from "../../i18n/languageNames.ts";
import { formatDate, formatEur } from "../../i18n/format.ts";
import type { CardBrowserCard } from "./types.ts";

// D-078: loaded on the first click of a price pill.
const PriceHistoryDialog = lazy(() => import("../prices/PriceHistoryDialog.tsx"));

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
 * language, and the non-foil and foil price pills. Each pill opens that
 * finish's price history (D-078).
 */
export default function PrintInfo({ card, title, titleAccessory, children }: PrintInfoProps) {
  const { t, i18n } = useTranslation("cards");
  const [historyFinish, setHistoryFinish] = useState<"nonFoil" | "foil" | null>(null);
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
        <button
          type="button"
          className="print-info__price"
          aria-haspopup="dialog"
          title={t("priceHistory.open")}
          onClick={() => setHistoryFinish("nonFoil")}
        >
          {t("details.nonFoil", { price: formatEur(card.prices?.eur, i18n.language) ?? "—" })}
        </button>
        <button
          type="button"
          className="print-info__price print-info__price--foil"
          aria-haspopup="dialog"
          title={t("priceHistory.open")}
          onClick={() => setHistoryFinish("foil")}
        >
          {t("details.foil", { price: formatEur(card.prices?.eur_foil, i18n.language) ?? "—" })}
        </button>
      </div>
      {historyFinish && (
        <Suspense fallback={null}>
          <PriceHistoryDialog
            card={card}
            finish={historyFinish}
            onClose={() => setHistoryFinish(null)}
          />
        </Suspense>
      )}
      {children}
    </>
  );
}
