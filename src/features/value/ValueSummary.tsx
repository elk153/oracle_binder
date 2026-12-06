import { useTranslation } from "react-i18next";
import { formatDay, formatEur } from "../../i18n/format.ts";
import type { ValueFigure, ValueSummaryData } from "./collectionValue.ts";
import "./ValueSummary.css";

type Props = {
  /** The figures, or null while the prices are still loading. */
  summary: ValueSummaryData | null;
  /** Accessible name of the whole summary, e.g. "Value of Farde noire". */
  label: string;
  /**
   * Binders hold only owned copies: show proxies and virtual as "—" so the
   * binder and deck lists keep the same layout (D-076).
   */
  ownedOnly?: boolean;
  /** Small version above a binder or deck cover (D-082): no source line. */
  compact?: boolean;
  /** When the prices were fetched (the query's `dataUpdatedAt`). */
  pricesUpdatedAt?: number;
};

const FIGURES = ["owned", "proxies", "virtual"] as const;

/**
 * D-076: the current value of a set of cards in three figures (owned,
 * proxies, virtual), from Scryfall EUR prices. Display only: the caller
 * computes the figures with `summarizeValue`.
 */
export default function ValueSummary({
  summary,
  label,
  ownedOnly = false,
  compact = false,
  pricesUpdatedAt,
}: Props) {
  const { t, i18n } = useTranslation();
  const date = formatDay(pricesUpdatedAt, i18n.language);

  function amount(figure: ValueFigure) {
    if (figure.count === 0) return "—";
    if (figure.withoutPrice === figure.count) return "—";
    return formatEur(figure.total.toFixed(2), i18n.language) ?? "—";
  }

  return (
    <section
      className={`value-summary${compact ? " value-summary--compact" : ""}`}
      aria-label={label}
      aria-busy={summary === null}
    >
      <dl className="value-summary__figures">
        {FIGURES.map((name) => {
          const figure = summary?.[name];
          const hidden = ownedOnly && name !== "owned";
          return (
            <div className="value-summary__figure" key={name}>
              <dt className="value-summary__name">{t(`value.${name}`)}</dt>
              <dd className="value-summary__amount">
                {figure && !hidden ? amount(figure) : "—"}
              </dd>
              {figure && !hidden && figure.withoutPrice > 0 && (
                <dd className="value-summary__missing">
                  {t("value.withoutPrice", { count: figure.withoutPrice })}
                </dd>
              )}
            </div>
          );
        })}
      </dl>
      {summary === null && (
        <p className="value-summary__source">{t("value.loading")}</p>
      )}
      {summary !== null && !compact && (
        <p className="value-summary__source">
          {date ? t("value.sourceWithDate", { date }) : t("value.source")}
        </p>
      )}
    </section>
  );
}
