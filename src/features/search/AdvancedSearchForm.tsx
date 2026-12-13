import { useMemo, useState, type FormEvent } from "react";
import { useQueryStates } from "nuqs";
import { useForm } from "@tanstack/react-form";
import useFetchUrl from "../../hooks/useFetchUrl.ts";
import useCardSymbols, { type CardSymbol } from "../../hooks/useCardSymbols.ts";
import { isScryfallSet } from "../card-browser/mulliganSets.ts";
import { useTranslation } from "react-i18next";
import { CARD_LANGUAGES } from "../cardLanguages.ts";
import { displayLanguageName } from "../../i18n/languageNames.ts";
import "../../locales/search.ts";
import NameAutocomplete from "./NameAutocomplete.tsx";
import { advancedSearchParsers } from "./advancedSearchParams.ts";
import {
  EMPTY_DRAFT,
  setCodeFor,
  toDraft,
  toFilters,
  toggleItem,
} from "./advancedSearchDraft.ts";
import { isValidManaSequence } from "./toScryfallQuery.ts";
import {
  ADVANCED_COLORS,
  ADVANCED_RARITIES,
  COLOR_OPERATORS,
  FORMAT_LEGALITIES,
  IDENTITY_OPERATORS,
  SCRYFALL_FORMATS,
  SEARCH_LANGUAGES,
  type ColorOperator,
  type FormatFilter,
  type FormatLegality,
  type IdentityOperator,
} from "./types.ts";
import "./AdvancedSearchForm.css";

const NO_DATA: unknown[] = [];

/** Returns the matching option, typed as the union, or undefined. */
function findLiteral<T extends string>(
  options: readonly T[],
  value: string,
): T | undefined {
  return options.find((option) => option === value);
}

/** Shows a symbol string such as {2}{U}{U} as Scryfall's symbol images. */
function SymbolString({
  value,
  symbolsByText,
}: {
  value: string;
  symbolsByText: ReadonlyMap<string, CardSymbol>;
}) {
  const tokens = value.match(/\{[^}]+\}/g) ?? [];
  return (
    <>
      {tokens.map((token, index) => {
        const symbol = symbolsByText.get(token);
        return symbol ? (
          <img
            key={`${token}-${index}`}
            className="advanced-search__symbol"
            src={symbol.svg_uri}
            alt={symbol.english}
          />
        ) : (
          <span key={`${token}-${index}`}>{token}</span>
        );
      })}
    </>
  );
}

type AdvancedSearchFormProps = {
  nameSuggestions: readonly string[];
};

/**
 * D-096: the fields run on TanStack Form. Its values start from the URL and
 * follow it until the person edits a field; Search copies them to the URL
 * (nuqs, D-050 to D-055) and Reset clears both. An unknown set is reported
 * under the Set field when it loses focus and on Search.
 */
export default function AdvancedSearchForm({
  nameSuggestions,
}: AdvancedSearchFormProps) {
  const [filters, setFilters] = useQueryStates(advancedSearchParsers);
  const { t, i18n } = useTranslation("search");
  const { t: tGlossary } = useTranslation("glossary");
  // "modern:banned" → "modern · banned" in the interface language.
  const formatChipLabel = (entry: FormatFilter) => {
    const [format, legality] = entry.split(":") as [string, FormatLegality];
    return `${format} · ${tGlossary(`legality.${legality}`)}`;
  };
  const { symbols, error: symbolsError } = useCardSymbols();
  // Same query key as the prefetch in App.tsx, so this reads the cache.
  const setsQuery = useFetchUrl("scryfallSets", "https://api.scryfall.com/sets");
  const sets = useMemo(
    () => (setsQuery.data ?? NO_DATA).filter(isScryfallSet),
    [setsQuery.data],
  );
  const setNames = useMemo(() => sets.map((item) => item.name), [sets]);
  const [formatChoice, setFormatChoice] = useState<string>(SCRYFALL_FORMATS[0]);
  const [legalityChoice, setLegalityChoice] = useState<string>(
    FORMAT_LEGALITIES[0],
  );

  const form = useForm({
    defaultValues: toDraft(filters, sets),
    onSubmit: ({ value }) => {
      void setFilters(toFilters(value, setCodeFor(value.set, sets) ?? ""));
    },
  });

  // The set error is the text that was not found, so the message can name it
  // and disappears as soon as the field holds something else.
  const unknownSet = (value: string) =>
    setCodeFor(value, sets) === undefined ? value.trim() : undefined;

  const symbolsByText = useMemo(
    () => new Map(symbols.map((symbol) => [symbol.symbol, symbol])),
    [symbols],
  );
  const textSymbols = useMemo(
    () => symbols.filter((symbol) => !symbol.funny),
    [symbols],
  );
  // Only symbols the query builder accepts in a mana cost (no {T}, no {20}).
  const manaSymbols = useMemo(
    () =>
      symbols.filter(
        (symbol) =>
          symbol.appears_in_mana_costs &&
          !symbol.funny &&
          isValidManaSequence(symbol.symbol),
      ),
    [symbols],
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void form.handleSubmit();
  }

  function reset() {
    void setFilters(null); // null clears every s_ parameter from the URL
    form.reset(EMPTY_DRAFT);
  }

  const textField = (
    name: "type" | "flavor" | "text",
    label: string,
    placeholder?: string,
  ) => (
    <form.Field name={name}>
      {(field) => (
        <label className="field">
          <span>{label}</span>
          <input
            className="field__input"
            type="text"
            placeholder={placeholder}
            value={field.state.value}
            onChange={(event) => field.handleChange(event.currentTarget.value)}
            onBlur={field.handleBlur}
          />
        </label>
      )}
    </form.Field>
  );

  const priceField = (name: "priceMin" | "priceMax", label: string) => (
    <form.Field name={name}>
      {(field) => (
        <label className="field advanced-search__grow">
          <span>{label}</span>
          <input
            className="field__input"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={field.state.value}
            onChange={(event) => field.handleChange(event.currentTarget.value)}
            onBlur={field.handleBlur}
          />
        </label>
      )}
    </form.Field>
  );

  const colorField = (
    name: "colors" | "identity",
    opName: "colorsOp" | "identityOp",
    legend: string,
    operators: readonly (ColorOperator | IdentityOperator)[],
  ) => (
    <fieldset className="advanced-search__fieldset">
      <legend className="advanced-search__legend">{legend}</legend>
      <form.Field name={name}>
        {(field) => (
          <div className="advanced-search__options">
            {ADVANCED_COLORS.map((color) => (
              <label key={color} className="advanced-search__option">
                <input
                  type="checkbox"
                  checked={field.state.value.includes(color)}
                  onChange={() => field.handleChange(toggleItem(field.state.value, color))}
                />
                {tGlossary(`color.${color}`)}
              </label>
            ))}
          </div>
        )}
      </form.Field>
      <form.Field name={opName}>
        {(field) => (
          <label className="field">
            <span>{t("form.match")}</span>
            <select
              className="field__input"
              value={field.state.value}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (opName === "colorsOp") {
                  const operator = findLiteral(COLOR_OPERATORS, value);
                  if (operator) form.setFieldValue("colorsOp", operator);
                } else {
                  const operator = findLiteral(IDENTITY_OPERATORS, value);
                  if (operator) form.setFieldValue("identityOp", operator);
                }
              }}
              onBlur={field.handleBlur}
            >
              {operators.map((operator) => (
                <option key={operator} value={operator}>
                  {t(`form.${operator}`)}
                </option>
              ))}
            </select>
          </label>
        )}
      </form.Field>
    </fieldset>
  );

  return (
    <form className="advanced-search" role="search" onSubmit={submit}>
      <div className="advanced-search__grid">
        <form.Field name="name">
          {(field) => (
            <NameAutocomplete
              label={t("cardName")}
              names={nameSuggestions}
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
            />
          )}
        </form.Field>

        <form.Field
          name="set"
          validators={{
            // On blur only once the list is loaded; Search always checks.
            onBlur: ({ value }) => (sets.length > 0 ? unknownSet(value) : undefined),
            onSubmit: ({ value }) => unknownSet(value),
          }}
        >
          {(field) => {
            const missing = field.state.meta.errors.find(
              (error): error is string => error === field.state.value.trim(),
            );
            return (
              <div>
                <NameAutocomplete
                  label={t("form.set")}
                  placeholder={t("form.setPlaceholder")}
                  names={setNames}
                  value={field.state.value}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  invalid={missing !== undefined}
                />
                {missing !== undefined && (
                  <p className="advanced-search__error" role="alert">
                    {t("form.unknownSet", { set: missing })}
                  </p>
                )}
              </div>
            );
          }}
        </form.Field>

        <form.Field name="lang">
          {(field) => (
            <label className="field">
              <span>{t("form.language")}</span>
              <select
                className="field__input"
                value={field.state.value}
                onChange={(event) =>
                  field.handleChange(
                    findLiteral(SEARCH_LANGUAGES, event.currentTarget.value) ?? "",
                  )
                }
                onBlur={field.handleBlur}
              >
                <option value="">{t("form.anyLanguage")}</option>
                {CARD_LANGUAGES.map((language) => (
                  <option key={language.code} value={language.code}>
                    {displayLanguageName(language.code, i18n.language)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </form.Field>

        {textField("type", t("form.typeLine"), t("form.typePlaceholder"))}
        {textField("flavor", t("form.flavor"))}
        {textField("text", t("form.text"), t("form.textPlaceholder"))}

        <label className="field">
          <span>{t("form.insertSymbol")}</span>
          <select
            className="field__input"
            value=""
            disabled={textSymbols.length === 0}
            onChange={(event) => {
              const symbol = event.currentTarget.value;
              if (symbol) form.setFieldValue("text", (text) => text + symbol);
            }}
          >
            <option value="">{t("form.chooseSymbol")}</option>
            {textSymbols.map((symbol) => (
              <option key={symbol.symbol} value={symbol.symbol}>
                {symbol.symbol} — {symbol.english}
              </option>
            ))}
          </select>
        </label>

        <form.Field name="mana">
          {(field) => (
            <div className="field">
              <span id="advanced-mana-label">{t("form.manaCost")}</span>
              <div className="advanced-search__mana">
                <output
                  className="advanced-search__mana-value"
                  aria-labelledby="advanced-mana-label"
                >
                  {field.state.value ? (
                    <SymbolString value={field.state.value} symbolsByText={symbolsByText} />
                  ) : (
                    <span className="advanced-search__hint">{t("form.noSymbols")}</span>
                  )}
                </output>
                <button
                  type="button"
                  className="advanced-search__secondary"
                  onClick={() => field.handleChange("")}
                  disabled={!field.state.value}
                >
                  {t("form.clearMana")}
                </button>
              </div>
              <select
                className="field__input"
                aria-labelledby="advanced-mana-label"
                value=""
                disabled={manaSymbols.length === 0}
                onChange={(event) => {
                  const symbol = event.currentTarget.value;
                  if (symbol) field.handleChange(field.state.value + symbol);
                }}
              >
                <option value="">{t("form.addSymbol")}</option>
                {manaSymbols.map((symbol) => (
                  <option key={symbol.symbol} value={symbol.symbol}>
                    {symbol.symbol} — {symbol.english}
                  </option>
                ))}
              </select>
            </div>
          )}
        </form.Field>

        {colorField("colors", "colorsOp", t("form.colors"), COLOR_OPERATORS)}
        {colorField("identity", "identityOp", t("form.identity"), IDENTITY_OPERATORS)}

        <fieldset className="advanced-search__fieldset">
          <legend className="advanced-search__legend">{t("form.rarity")}</legend>
          <form.Field name="rarity">
            {(field) => (
              <div className="advanced-search__options">
                {ADVANCED_RARITIES.map((rarity) => (
                  <label key={rarity} className="advanced-search__option advanced-search__capitalize">
                    <input
                      type="checkbox"
                      checked={field.state.value.includes(rarity)}
                      onChange={() => field.handleChange(toggleItem(field.state.value, rarity))}
                    />
                    {tGlossary(`rarity.${rarity}`)}
                  </label>
                ))}
              </div>
            )}
          </form.Field>
        </fieldset>

        <fieldset className="advanced-search__fieldset">
          <legend className="advanced-search__legend">{t("form.price")}</legend>
          <div className="advanced-search__prices">
            {priceField("priceMin", t("form.min"))}
            {priceField("priceMax", t("form.max"))}
          </div>
        </fieldset>

        <form.Field name="formats" mode="array">
          {(field) => (
            <fieldset className="advanced-search__fieldset advanced-search__fieldset--wide">
              <legend className="advanced-search__legend">{t("form.formatLegality")}</legend>
              <div className="advanced-search__formats">
                <label className="field advanced-search__grow">
                  <span>{t("form.format")}</span>
                  <select
                    className="field__input"
                    value={formatChoice}
                    onChange={(event) => setFormatChoice(event.currentTarget.value)}
                  >
                    {SCRYFALL_FORMATS.map((format) => (
                      <option key={format} value={format}>
                        {format}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field advanced-search__grow">
                  <span>{t("form.status")}</span>
                  <select
                    className="field__input"
                    value={legalityChoice}
                    onChange={(event) => setLegalityChoice(event.currentTarget.value)}
                  >
                    {FORMAT_LEGALITIES.map((legality) => (
                      <option key={legality} value={legality}>
                        {tGlossary(`legality.${legality}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="advanced-search__secondary"
                  onClick={() => {
                    const format = findLiteral(SCRYFALL_FORMATS, formatChoice);
                    const legality = findLiteral(FORMAT_LEGALITIES, legalityChoice);
                    if (!format || !legality) return;
                    const entry: FormatFilter = `${format}:${legality}`;
                    if (!field.state.value.includes(entry)) field.pushValue(entry);
                  }}
                >
                  {t("form.add")}
                </button>
              </div>
              {field.state.value.length > 0 && (
                <ul className="advanced-search__chips" aria-label={t("form.selectedFormats")}>
                  {field.state.value.map((entry, index) => (
                    <li key={entry} className="advanced-search__chip">
                      {formatChipLabel(entry)}
                      <button
                        className="advanced-search__chip-remove"
                        type="button"
                        aria-label={t("form.remove", { entry })}
                        onClick={() => field.removeValue(index)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
          )}
        </form.Field>
      </div>

      {(symbolsError || setsQuery.error) && (
        <p className="advanced-search__error" role="status">
          {t("form.listsUnavailable", {
            messages: [symbolsError, setsQuery.error]
              .filter((error) => error !== null)
              .map((error) => error.message)
              .join("; "),
          })}
        </p>
      )}

      <div className="advanced-search__actions">
        <button type="submit" className="advanced-search__submit">
          {t("submit")}
        </button>
        <button
          type="button"
          className="advanced-search__secondary"
          onClick={reset}
        >
          {t("reset")}
        </button>
      </div>
    </form>
  );
}
