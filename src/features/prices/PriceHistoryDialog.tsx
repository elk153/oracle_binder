import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import "../../locales/cards.ts";
import { formatDate, formatEur } from "../../i18n/format.ts";
import type { CardBrowserCard } from "../card-browser/types.ts";
import PriceHistoryChart from "./PriceHistoryChart.tsx";
import { dayToIsoDate, summarizeHistory, type PriceSeries } from "./priceHistory.ts";
import usePriceHistory from "./usePriceHistory.ts";
import "../binder/Binder.css";
import "./PriceHistoryDialog.css";

type PriceHistoryDialogProps = {
  card: CardBrowserCard;
  finish: "nonFoil" | "foil";
  onClose: () => void;
};

const SERIES: Record<PriceHistoryDialogProps["finish"], PriceSeries> = {
  nonFoil: "cm.n",
  foil: "cm.f",
};

/**
 * D-078: the price history of one printing and finish over the last 90
 * days, opened from a price pill. Shown above every other layer (also the
 * card details overlay), so it keeps Escape and Tab to itself while open.
 */
export default function PriceHistoryDialog({ card, finish, onClose }: PriceHistoryDialogProps) {
  const { t, i18n } = useTranslation("cards");
  const language = i18n.language;
  const titleId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const history = usePriceHistory(card.id, SERIES[finish], true);

  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    // Capture phase: the card details overlay listens on window too.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      event.stopPropagation();
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = dialogRef.current?.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || !inside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [onClose]);

  const formatPrice = (cents: number) => formatEur(String(cents / 100), language) ?? "—";
  const formatDay = (day: number) => formatDate(dayToIsoDate(day), language) ?? "";
  const todayPrice = formatEur(finish === "foil" ? card.prices?.eur_foil : card.prices?.eur, language);
  const summary = history.data ? summarizeHistory(history.data.points) : null;
  const finishLabel = finish === "foil" ? t("priceHistory.foil") : t("priceHistory.nonFoil");

  let body;
  if (history.isPending) {
    body = <p className="price-history__status">{t("priceHistory.loading")}</p>;
  } else if (history.isError || !history.data || !summary) {
    body = (
      <p className="price-history__status">
        {history.isError ? t("priceHistory.failed") : t("priceHistory.none")}
      </p>
    );
  } else {
    const sign = summary.changeCents > 0 ? "+" : summary.changeCents < 0 ? "−" : "±";
    const changePrice = formatPrice(Math.abs(summary.changeCents));
    const changePercent =
      summary.changePercent === null
        ? ""
        : ` (${sign}${new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(
            Math.abs(summary.changePercent),
          )} %)`;
    const changeText = `${sign}${changePrice}${changePercent}`;
    const direction =
      summary.changeCents > 0 ? "up" : summary.changeCents < 0 ? "down" : "flat";

    body = (
      <>
        <PriceHistoryChart
          points={history.data.points}
          finish={finish}
          formatPrice={formatPrice}
          formatDay={formatDay}
          label={t("priceHistory.chartLabel", {
            from: formatDay(summary.first.day),
            to: formatDay(summary.last.day),
            first: formatPrice(summary.first.cents),
            last: formatPrice(summary.last.cents),
            low: formatPrice(summary.low.cents),
            high: formatPrice(summary.high.cents),
          })}
        />
        <dl className="price-history__facts">
          <div>
            <dt className="price-history__label">{t("priceHistory.today")}</dt>
            <dd className="price-history__value">
              {todayPrice ?? "—"}
              <span className="price-history__note">
                {t("priceHistory.lastInHistory", {
                  price: formatPrice(summary.last.cents),
                  date: formatDay(summary.last.day),
                })}
              </span>
            </dd>
          </div>
          <div>
            <dt className="price-history__label">{t("priceHistory.change")}</dt>
            <dd className={`price-history__value price-history__change price-history__change--${direction}`}>
              {changeText}
              <span className="price-history__note">
                {t("priceHistory.since", { date: formatDay(summary.first.day) })}
              </span>
            </dd>
          </div>
          <div>
            <dt className="price-history__label">{t("priceHistory.lowest")}</dt>
            <dd className="price-history__value">
              {formatPrice(summary.low.cents)}
              <span className="price-history__note">{formatDay(summary.low.day)}</span>
            </dd>
          </div>
          <div>
            <dt className="price-history__label">{t("priceHistory.highest")}</dt>
            <dd className="price-history__value">
              {formatPrice(summary.high.cents)}
              <span className="price-history__note">{formatDay(summary.high.day)}</span>
            </dd>
          </div>
        </dl>
        <p className="price-history__source">
          {t("priceHistory.source", { date: formatDay(history.data.asOfDay) })}
        </p>
      </>
    );
  }

  return createPortal(
    <div
      className="binder-dialog-backdrop price-history-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className="binder-dialog price-history"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="binder-dialog__header">
          <div className="price-history__heading">
            <h2 id={titleId} className="binder-dialog__title">
              {t("priceHistory.title", { name: card.name })}
            </h2>
            <p className="price-history__subtitle">
              {card.set?.toUpperCase() ?? "—"} / {card.collector_number ?? "—"} · {finishLabel} ·{" "}
              {t("priceHistory.period")}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="binder-dialog__close"
            aria-label={t("priceHistory.close")}
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="price-history__body">{body}</div>
      </section>
    </div>,
    document.body,
  );
}
