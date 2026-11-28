import i18n from "i18next";
import { useTranslation } from "react-i18next";
import useCopyValueLabel, { useLanguageOptions } from "../binder/useCopyValueLabel.ts";
import { displayLanguageName } from "../../i18n/languageNames.ts";
import "../../locales/scan.ts";
import { useId, useState } from "react";
import useCardPrintings from "../card-browser/useCardPrintings.ts";
import { printingsInLanguage } from "../card-browser/printingLanguages.ts";
import type { CardBrowserCard } from "../card-browser/types.ts";
import {
  languageCodeOfName,
  languageCodeOfPrinted,
  languageNameOfCode,
} from "../cardLanguages.ts";
import { FINISHES } from "../binder/copyOptions.ts";
import { guessFinish } from "./addSession.ts";
import type { Finish } from "./addSession.ts";
import { languageNameOf } from "./parseCollectorLine.ts";
import type { FinishAndLanguage } from "./parseCollectorLine.ts";
import "./AddConfirm.css";

export type { Finish };

export type AddConfirmation = {
  card: CardBrowserCard; // the printing to add, possibly changed by the user
  finish: Finish | null; // null for proxies, which have no finish
  language: string | null; // the copies' language; null for none or proxies
  quantity: number;
};

type AddConfirmProps = {
  card: CardBrowserCard; // the recognized printing
  showFinish: boolean; // owned copies only
  choosePrinting?: boolean; // open the printing list at once (card found by name)
  // Read on the card (D-066): pre-select the finish and the language.
  read?: FinishAndLanguage;
  defaultLanguage?: string | null; // the session's language, used when none was read
  onConfirm: (confirmation: AddConfirmation) => void;
  onSkip: () => void;
};

const MAX_QUANTITY = 20;

function imageOf(card: CardBrowserCard): string | undefined {
  return card.image_uris?.normal ?? card.card_faces?.[0]?.image_uris?.normal;
}

function printingLabel(card: CardBrowserCard): string {
  const set = card.set_name ?? card.set?.toUpperCase() ?? i18n.t("scan:confirm.unknownSet");
  // D-074: a non-English printing names its language (in the interface language, D-075).
  const language =
    card.lang && card.lang !== "en" ? ` · ${displayLanguageName(card.lang, i18n.language)}` : "";
  return `${set} #${card.collector_number ?? "?"}${language}`;
}

// D-074: the language a non-English printing is in, as the app names it.
function foreignLanguageOf(card: CardBrowserCard): string | null {
  return card.lang && card.lang !== "en" ? languageNameOfCode(card.lang) : null;
}

// Confirm step of the scanner's Add mode (D-064), shown over the camera for
// each recognized card: check the printing (and change it), pick the finish
// and the quantity, then confirm or skip.
export default function AddConfirm({
  card,
  showFinish,
  choosePrinting = false,
  read = { foilMark: null, language: null },
  defaultLanguage = null,
  onConfirm,
  onSkip,
}: AddConfirmProps) {
  const { t } = useTranslation("scan");
  const valueLabel = useCopyValueLabel();
  const languageOptions = useLanguageOptions();
  const [printing, setPrinting] = useState(card);
  const [isChoosingPrinting, setIsChoosingPrinting] = useState(choosePrinting);
  // Each card starts at the finish guessed from its foil mark (D-066).
  const [finishIndex, setFinishIndex] = useState(() =>
    FINISHES.indexOf(guessFinish(read.foilMark, card.finishes)),
  );
  // The printed language wins over the session default when the app knows
  // it; then the language of a non-English printing (D-074).
  const readLanguage = languageNameOf(read.language);
  const [language, setLanguage] = useState(
    readLanguage ?? foreignLanguageOf(card) ?? defaultLanguage ?? "",
  );
  const languageId = useId();
  const [quantity, setQuantity] = useState(1);
  const finishId = useId();

  // The printings load only once "Change printing" is opened: no URL, no
  // request. Same loader and cache as the card details overlay (all
  // languages, D-074); the list shows the printings in the wanted language:
  // the chosen one, else the one read on the card, else the printing's own.
  const printings = useCardPrintings(isChoosingPrinting ? card.prints_search_uri : undefined);
  const wantedLanguage =
    (showFinish ? languageCodeOfName(language) : null) ??
    languageCodeOfPrinted(read.language) ??
    printing.lang ??
    "en";
  const prints = printingsInLanguage(printings.prints, wantedLanguage, printing);

  const image = imageOf(printing);

  return (
    <section className="scan-confirm" aria-label={t("confirm.label", { name: printing.printed_name ?? printing.name })}>
      <div className="scan-confirm__card">
        {image && <img className="scan-confirm__image" src={image} alt="" />}
        <div className="scan-confirm__details">
          {/* D-074: a non-English printing shows its printed name. */}
          <h2 className="scan-confirm__name">{printing.printed_name ?? printing.name}</h2>
          <p className="scan-confirm__printing">{printingLabel(printing)}</p>
          {!isChoosingPrinting && (
            <button
              type="button"
              className="scan-confirm__change"
              onClick={() => setIsChoosingPrinting(true)}
            >
              {t("confirm.changePrinting")}
            </button>
          )}
        </div>
      </div>

      {isChoosingPrinting && (
        <label className="field">
          {t("confirm.printing")}
          {printings.isLoading ? (
            <span className="scan-confirm__hint" role="status">{t("confirm.loadingPrintings")}</span>
          ) : printings.error ? (
            <span className="scan-confirm__hint" role="alert">
              {t("confirm.printingsFailed", { message: printings.error.message })}
            </span>
          ) : (
            <select
              className="field__input"
              value={printing.id}
              onChange={(event) => {
                const chosen = prints.find((print) => print.id === event.currentTarget.value);
                if (chosen) {
                  setPrinting(chosen);
                }
              }}
            >
              {prints.map((print) => (
                <option key={print.id} value={print.id}>
                  {printingLabel(print)}
                </option>
              ))}
            </select>
          )}
        </label>
      )}

      {showFinish && (
        <div className="field">
          <label htmlFor={finishId}>{t("confirm.finish")}</label>
          <input
            id={finishId}
            className="scan-confirm__slider"
            type="range"
            min={0}
            max={FINISHES.length - 1}
            step={1}
            value={finishIndex}
            aria-valuetext={valueLabel(FINISHES[finishIndex])}
            onChange={(event) => setFinishIndex(Number(event.currentTarget.value))}
          />
          <div className="scan-confirm__finish-labels" aria-hidden="true">
            {FINISHES.map((finish, index) => (
              <span
                key={finish}
                className={`scan-confirm__finish-label${
                  index === finishIndex ? " scan-confirm__finish-label--active" : ""
                }`}
              >
                {valueLabel(finish)}
              </span>
            ))}
          </div>
        </div>
      )}

      {showFinish && (
        <div className="field">
          <label htmlFor={languageId}>
            {t("confirm.language")}
            {readLanguage && language === readLanguage && (
              <span className="scan-confirm__hint">{t("confirm.readOnCard")}</span>
            )}
          </label>
          <select
            id={languageId}
            className="field__input"
            value={language}
            onChange={(event) => {
              const name = event.currentTarget.value;
              setLanguage(name);
              // D-074: when the printings are loaded, follow the language
              // with the same set and number in it, if Scryfall has one.
              const code = languageCodeOfName(name);
              const same = printings.prints.find(
                (print) =>
                  print.lang === code &&
                  print.set === printing.set &&
                  print.collector_number === printing.collector_number,
              );
              if (same) setPrinting(same);
            }}
          >
            <option value="">{t("confirm.notSet")}</option>
            {languageOptions.map((name) => (
              <option key={name} value={name}>
                {valueLabel(name)}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="scan-confirm__quantity">
        <span className="scan-confirm__quantity-label">{t("confirm.quantity")}</span>
        <button
          type="button"
          className="page__control page__button scan-confirm__step"
          onClick={() => setQuantity((current) => Math.max(1, current - 1))}
          disabled={quantity <= 1}
          aria-label={t("confirm.oneLess")}
        >
          −
        </button>
        <output className="scan-confirm__count" aria-live="polite">
          {quantity}
        </output>
        <button
          type="button"
          className="page__control page__button scan-confirm__step"
          onClick={() => setQuantity((current) => Math.min(MAX_QUANTITY, current + 1))}
          disabled={quantity >= MAX_QUANTITY}
          aria-label={t("confirm.oneMore")}
        >
          +
        </button>
      </div>

      <div className="scan-confirm__actions">
        <button
          type="button"
          className="page__action scan-confirm__confirm"
          onClick={() =>
            onConfirm({
              card: printing,
              finish: showFinish ? FINISHES[finishIndex] : null,
              language: showFinish && language ? language : null,
              quantity,
            })
          }
        >
          {t("confirm.add", { count: quantity })}
        </button>
        <button type="button" className="page__control page__button" onClick={onSkip}>
          {t("confirm.skip")}
        </button>
      </div>
    </section>
  );
}
