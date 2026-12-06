import { useTranslation } from "react-i18next";
import "../../locales/cards.ts";
import { displayLanguageName } from "../../i18n/languageNames.ts";
import { formatDate, formatEur } from "../../i18n/format.ts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import CardRenderer from "../scryfall-card-renderer/CardRenderer.tsx";
import OracleText from "../scryfall-card-renderer/components/OracleText.tsx";
import IconClose from "../../assets/icons/IconClose.tsx";
import useScryfallCardsSearch from "./useScryfallCardsSearch.ts";
import fetchCardRulings from "./fetchCardRulings.ts";
import CardTile from "./CardTile.tsx";
import useCardPrintings from "./useCardPrintings.ts";
import {
  defaultPrintingLanguages,
  filterByLanguages,
  printingLanguages,
  toggleLanguage,
} from "./printingLanguages.ts";
import type { TextLanguage } from "../scryfall-card-renderer/types.ts";
import type { BinderCopy } from "../binder/useBinderCopies.ts";
import type { Binder } from "../binder/useBinders.ts";
import type { CopyFormValues } from "../binder/BinderCopyForm.tsx";
import type { DeckActions } from "../decks/useDeckManagement.ts";
import type { DeckEntryActions } from "../decks/deckEntryActions.ts";
import type { CardAction, CardBrowserCard, CardBrowserFace } from "./types.ts";
import { isCardBrowserCard } from "./types.ts";
import "./CardDetailsOverlay.css";

type CardDetailsOverlayProps = {
  cardId: string;
  fallbackCard?: CardBrowserCard;
  onAction: (action: CardAction, card: CardBrowserCard) => void;
  favoriteIds: ReadonlySet<string>;
  favoriteActionDisabled: boolean;
  binderCopiesByScryfallId: ReadonlyMap<string, BinderCopy[]>;
  binders: Binder[];
  isBinderPending: boolean;
  canManageBinder: boolean;
  onAddBinderCopy: (card: CardBrowserCard) => void;
  onUpdateBinderCopy: (copy: BinderCopy, values: CopyFormValues) => Promise<boolean>;
  onDisposeBinderCopy: (
    copy: BinderCopy,
    status: "sold" | "lost" | "given_away",
  ) => void;
  onRestoreBinderCopy: (copy: BinderCopy) => void;
  onDeleteBinderCopy: (copy: BinderCopy) => void;
  deckActions: DeckActions;
  /** D-079 take-out actions for the deck popover. */
  deckEntryActions?: DeckEntryActions;
  canManageDeck: boolean;
  /** Opens another card in this overlay (used by meld cards); optional. */
  onOpenCard?: (cardId: string) => void;
  onClose: () => void;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const LEGALITIES = ["legal", "restricted", "banned", "not_legal"] as const;

/** Scryfall's legality values the glossary names (D-075). */
function isLegality(value: string): value is (typeof LEGALITIES)[number] {
  return (LEGALITIES as readonly string[]).includes(value);
}

/** D-074: true when Scryfall has printed (non-English) text for this printing. */
function hasPrintedText(card: CardBrowserCard): boolean {
  const parts: (CardBrowserCard | CardBrowserFace)[] = [card, ...(card.card_faces ?? [])];
  return parts.some(
    (part) => Boolean(part.printed_name || part.printed_type_line || part.printed_text),
  );
}

export default function CardDetailsOverlay({
  cardId,
  fallbackCard,
  onAction,
  favoriteIds,
  favoriteActionDisabled,
  binderCopiesByScryfallId,
  binders,
  isBinderPending,
  canManageBinder,
  onAddBinderCopy,
  onUpdateBinderCopy,
  onDisposeBinderCopy,
  onRestoreBinderCopy,
  onDeleteBinderCopy,
  deckActions,
  deckEntryActions,
  canManageDeck,
  onOpenCard,
  onClose,
}: CardDetailsOverlayProps) {
  const { t, i18n } = useTranslation("cards");
  const { t: tGlossary } = useTranslation("glossary");
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [popoverPortalTarget, setPopoverPortalTarget] =
    useState<HTMLElement | null>(null);
  const setDialogRef = useCallback((element: HTMLElement | null) => {
    dialogRef.current = element;
    setPopoverPortalTarget(element);
  }, []);
  const [selectedPrint, setSelectedPrint] = useState<CardBrowserCard | null>(null);
  const [faceIndex, setFaceIndex] = useState(0);
  const [textLanguage, setTextLanguage] = useState<TextLanguage>("printed");
  const cardQuery = useScryfallCardsSearch(
    fallbackCard ? null : `cards/${encodeURIComponent(cardId)}`,
    {},
    0,
  );
  const fetchedValue = cardQuery.data?.[0];
  const fetchedCard = isCardBrowserCard(fetchedValue) ? fetchedValue : undefined;
  const invalidCard = fetchedValue !== undefined && !fetchedCard;
  const originalCard = fallbackCard ?? fetchedCard;
  const displayCard = selectedPrint ?? originalCard;
  const faces = displayCard?.card_faces ?? [];
  const supportsFaceSelection =
    faces.length > 1 &&
    !["split", "adventure", "flip", "meld"].includes(displayCard?.layout ?? "");
  const activeFace = supportsFaceSelection ? faces[faceIndex] : undefined;
  const nextFace = supportsFaceSelection
    ? faces[(faceIndex + 1) % faces.length]
    : undefined;
  const artCropImage =
    activeFace?.image_uris?.art_crop ??
    displayCard?.image_uris?.art_crop;
  const artImage =
    artCropImage ??
    activeFace?.image_uris?.normal ??
    displayCard?.image_uris?.normal;
  const rulingsUri = originalCard?.rulings_uri;
  const rulingsQuery = useQuery({
    queryKey: ["fetchedUrl", "cardRulingsNormalized", rulingsUri],
    queryFn: () => {
      if (!rulingsUri) throw new Error("This card has no rulings URL.");
      return fetchCardRulings(rulingsUri);
    },
    enabled: Boolean(rulingsUri),
    staleTime: DAY_IN_MS,
  });
  // D-074: every printing in every language, loaded once (all pages); the
  // language pills then filter it locally, with no new request.
  const printings = useCardPrintings(originalCard?.prints_search_uri);
  const prints = printings.prints;
  const invalidPrintData = printings.invalid;
  const languages = useMemo(() => printingLanguages(prints), [prints]);
  // null until the person clicks a language: then the defaults apply.
  const [chosenLanguages, setChosenLanguages] = useState<ReadonlySet<string> | null>(null);
  const selectedLanguages =
    chosenLanguages ?? defaultPrintingLanguages(originalCard?.lang, languages);
  const shownPrints = filterByLanguages(prints, selectedLanguages);
  const contentCard = useMemo<CardBrowserCard | undefined>(() => {
    if (!displayCard || !supportsFaceSelection || faceIndex === 0) return displayCard;
    const selectedFaces: CardBrowserFace[] = displayCard.card_faces ?? [];
    return {
      ...displayCard,
      card_faces: [
        ...selectedFaces.slice(faceIndex),
        ...selectedFaces.slice(0, faceIndex),
      ],
    };
  }, [displayCard, faceIndex, supportsFaceSelection]);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && event.target === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const showsPrintedText = displayCard !== undefined && hasPrintedText(displayCard);
  const title =
    (showsPrintedText && textLanguage === "printed" ? displayCard?.printed_name : undefined) ??
    originalCard?.name ??
    t("details.title");
  const languageName = (code: string | undefined) => displayLanguageName(code, i18n.language);

  return (
    <section
      ref={setDialogRef}
      className="card-detail-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t("details.dialog", { title })}
    >
      <header className="card-detail-overlay__toolbar">
        <h2 className="card-detail-overlay__title">{title}</h2>
        <button
          ref={closeButtonRef}
          type="button"
          className="card-detail-overlay__close"
          aria-label={t("details.close")}
          onClick={onClose}
        >
          <IconClose />
        </button>
      </header>

      {!originalCard && cardQuery.isLoading && (
        <p className="card-detail-overlay__message" role="status">
          {t("details.loadingCard")}
        </p>
      )}
      {!originalCard && cardQuery.error && (
        <p className="card-detail-overlay__message card-detail-overlay__message--error" role="alert">
          {t("details.cardFailed", { message: cardQuery.error.message })}
        </p>
      )}
      {invalidCard && (
        <p className="card-detail-overlay__message card-detail-overlay__message--error" role="alert">
          {t("details.cardInvalid")}
        </p>
      )}

      {originalCard && displayCard && contentCard && (
        <div className="card-detail-overlay__columns">
          <div className="card-detail-overlay__details">
            <div
              className={`card-detail__art${artCropImage ? "" : " card-detail__art--full"}`}
            >
              {artImage && (
                <img
                  className="card-detail__art-image"
                  src={artImage}
                  alt={t("details.illustrationFor", { name: activeFace?.name ?? displayCard.name })}
                />
              )}
              <p
                className={`card-detail__artist${artCropImage ? "" : " card-detail__artist--outside"}`}
              >
                {t("details.illustrationBy", {
                  artist: activeFace?.artist ?? displayCard.artist ?? t("details.unknownArtist"),
                })}
              </p>
            </div>

            {nextFace && (
              <div className="card-detail__flip-control">
                <button
                  className="card-detail__flip-button"
                  type="button"
                  aria-label={t("details.flipTo", { name: nextFace.name })}
                  onClick={() => setFaceIndex((index) => (index + 1) % faces.length)}
                >
                  {t("details.flipTo", { name: nextFace.name })}
                </button>
              </div>
            )}

            <div className="card-detail__renderer">
              <CardRenderer
                key={`${displayCard.id}-${faceIndex}`}
                card={contentCard}
                textLanguage={textLanguage}
                showDetailsMetadata
                onOpenCard={onOpenCard}
              />
            </div>

            {showsPrintedText && (
              <div className="card-detail__text-language">
                <button
                  className="card-detail__text-language-button"
                  type="button"
                  aria-pressed={textLanguage === "oracle"}
                  onClick={() =>
                    setTextLanguage((current) => (current === "printed" ? "oracle" : "printed"))
                  }
                >
                  {textLanguage === "printed"
                    ? t("details.showEnglish")
                    : t("details.showPrinted", {
                        language: languageName(displayCard.lang) ?? t("details.printedText"),
                      })}
                </button>
              </div>
            )}

            <section className="card-detail__section">
              <h3 className="card-detail__section-title">{t("details.rulings")}</h3>
              {rulingsQuery.isLoading && <p role="status">{t("details.loadingRulings")}</p>}
              {rulingsQuery.error && (
                <p className="card-detail__error" role="alert">
                  {t("details.rulingsFailed", { message: rulingsQuery.error.message })}
                </p>
              )}
              {/* Rulings exist in English only (Scryfall has no other
                  language), so they are marked lang="en" for screen readers
                  and browser translation, with a note when the interface is
                  in another language (D-075). */}
              {!rulingsQuery.isLoading &&
                !rulingsQuery.error &&
                (rulingsQuery.data ?? []).length > 0 &&
                !i18n.language.startsWith("en") && (
                  <p className="card-detail__rulings-note">{t("details.rulingsEnglishOnly")}</p>
                )}
              {!rulingsQuery.isLoading && !rulingsQuery.error && (
                <ul className="card-detail__rulings">
                  {(rulingsQuery.data ?? []).length > 0 ? (
                    rulingsQuery.data?.map(({ id, source, date, ruling }, index) => (
                      <li key={`${id}-${date}-${index}`} className="card-detail__ruling">
                        <span lang="en">
                          <OracleText text={ruling} container="span" />
                        </span>
                        <em>{` (${source}, ${formatDate(date, i18n.language) ?? date})`}</em>
                      </li>
                    ))
                  ) : (
                    <li className="card-detail__ruling">{t("details.noRulings")}</li>
                  )}
                </ul>
              )}
            </section>

            <section className="card-detail__section">
              <h3 className="card-detail__section-title">{t("details.legalities")}</h3>
              <div className="card-detail__legalities">
                {Object.entries(displayCard.legalities ?? {}).map(([format, legality]) => (
                  <span
                    key={format}
                    className={`card-detail__legality card-detail__legality--${legality}`}
                  >
                    {format.replaceAll("_", " ")}:{" "}
                    {isLegality(legality)
                      ? tGlossary(`legality.${legality}`)
                      : legality.replaceAll("_", " ")}
                  </span>
                ))}
              </div>
            </section>
          </div>

          <section className="card-detail-overlay__prints" aria-label={t("details.prints")}>
            {languages.length > 0 && (
              <div
                className="card-detail__languages"
                role="group"
                aria-labelledby="card-detail-languages-title"
              >
                <h3 id="card-detail-languages-title" className="card-detail__languages-title">
                  {t("details.languages")}
                </h3>
                {/* Toggle buttons (aria-pressed): the code on the pill, the
                    full name in the tooltip and for screen readers. */}
                {languages.map((language) => {
                  const selected = selectedLanguages.has(language.code);
                  const label = t("details.languagePrintings", {
                    language: languageName(language.code) ?? language.name,
                    count: language.count,
                  });
                  return (
                    <button
                      key={language.code}
                      type="button"
                      className={`card-detail__language${
                        selected ? " card-detail__language--selected" : ""
                      }`}
                      aria-pressed={selected}
                      aria-label={label}
                      title={label}
                      onClick={() =>
                        setChosenLanguages(toggleLanguage(selectedLanguages, language.code))
                      }
                    >
                      {language.code.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            )}
            {printings.truncated && (
              <p className="card-detail__languages-note">
                {t("details.showingFirst", { shown: prints.length, total: printings.totalCards ?? "…" })}
              </p>
            )}
            {printings.isLoading && <p role="status">{t("details.loadingPrintings")}</p>}
            {printings.error && (
              <p className="card-detail__error" role="alert">
                {t("details.printingsFailed", { message: printings.error.message })}
              </p>
            )}
            {invalidPrintData && (
              <p className="card-detail__error" role="alert">
                {t("details.printsInvalid")}
              </p>
            )}
            {!printings.isLoading && !printings.error && !invalidPrintData && (
              <div className="card-detail__print-grid">
                {shownPrints.map((print) => (
                  <article className="card-detail__print" key={print.id}>
                    <div className="card-detail__print-info">
                      <h3 className="card-detail__print-name">{print.set_name ?? t("details.unknownSet")}</h3>
                      <p className="card-detail__print-meta">
                        {print.set?.toUpperCase() ?? "—"} / {print.collector_number ?? "—"}
                        {print.released_at ? ` · ${formatDate(print.released_at, i18n.language)}` : ""}
                        {print.lang && print.lang !== "en" ? ` · ${languageName(print.lang)}` : ""}
                      </p>
                      <div className="card-detail__prices">
                        <span className="card-detail__price">
                          {t("details.nonFoil", { price: formatEur(print.prices?.eur, i18n.language) ?? "—" })}
                        </span>
                        <span className="card-detail__price card-detail__price--foil">
                          {t("details.foil", { price: formatEur(print.prices?.eur_foil, i18n.language) ?? "—" })}
                        </span>
                      </div>
                    </div>
                    <CardTile
                      card={print}
                      onSelect={setSelectedPrint}
                      onAction={onAction}
                      isFavorite={favoriteIds.has(print.id)}
                      isFavoritePending={favoriteActionDisabled}
                      binderCopies={binderCopiesByScryfallId.get(print.id) ?? []}
                      binders={binders}
                      isBinderPending={isBinderPending}
                      canManageBinder={canManageBinder}
                      onAddBinderCopy={onAddBinderCopy}
                      onUpdateBinderCopy={onUpdateBinderCopy}
                      onDisposeBinderCopy={onDisposeBinderCopy}
                      onRestoreBinderCopy={onRestoreBinderCopy}
                      onDeleteBinderCopy={onDeleteBinderCopy}
                      deckActions={deckActions}
                      deckEntryActions={deckEntryActions}
                      canManageDeck={canManageDeck}
                      popoverPortalTarget={popoverPortalTarget}
                    />
                  </article>
                ))}
                {prints.length === 0 && <p>{t("details.noPrintings")}</p>}
                {prints.length > 0 && shownPrints.length === 0 && (
                  <p>{t("details.chooseLanguage")}</p>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
