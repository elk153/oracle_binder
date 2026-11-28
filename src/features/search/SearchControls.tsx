import { useTranslation } from "react-i18next";
import "../../locales/search.ts";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import SearchSourceToggle from "./SearchSourceToggle.tsx";
import NameAutocomplete from "./NameAutocomplete.tsx";
import AdvancedSearchForm from "./AdvancedSearchForm.tsx";
import type { SearchMode, SearchSource } from "./types.ts";
import "./SearchControls.css";

type SearchControlsProps = {
  query: string;
  nameSuggestions: readonly string[];
  nameSuggestionsError: Error | null;
};

export default function SearchControls({
  query: currentQuery,
  nameSuggestions,
  nameSuggestionsError,
}: SearchControlsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation("search");
  const [query, setQuery] = useState(currentQuery);
  const searchSource: SearchSource =
    searchParams.get("source") === "collection" ? "collection" : "scryfall";
  const searchMode: SearchMode =
    searchParams.get("s_mode") === "advanced" ? "advanced" : "simple";

  function setSource() {
    const next = new URLSearchParams(searchParams);
    if (searchSource === "collection") {
      next.delete("source");
    } else {
      next.set("source", "collection");
    }
    setSearchParams(next, { preventScrollReset: true });
  }

  function setMode(mode: SearchMode) {
    const next = new URLSearchParams(searchParams);
    if (mode === "simple") {
      next.delete("s_mode");
    } else {
      next.set("s_mode", mode);
    }
    setSearchParams(next, { preventScrollReset: true });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    const trimmedQuery = query.trim();
    if (trimmedQuery) {
      next.set("q", trimmedQuery);
    } else {
      next.delete("q");
    }
    next.delete("card");
    setSearchParams(next, { preventScrollReset: true });
  }

  return (
    <section className="search-controls" aria-labelledby="search-controls-title">
      <h1 id="search-controls-title" className="search-controls__title">{t("title")}</h1>
      <div className="search-controls__toggles">
        <div className="search-controls__source" role="group" aria-label={t("sourceGroup")}>
          <SearchSourceToggle value={searchSource} onToggle={setSource} />
        </div>
        <div className="search-controls__mode" role="group" aria-label={t("typeGroup")}>
          {(["simple", "advanced"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className="search-controls__mode-button"
              aria-pressed={searchMode === mode}
              onClick={() => setMode(mode)}
            >
              {mode === "simple" ? t("simple") : t("advanced")}
            </button>
          ))}
        </div>
      </div>
      {searchMode === "simple" && (
        <form className="search-controls__form" role="search" onSubmit={submitSearch}>
          <NameAutocomplete
            label={t("cardName")}
            names={nameSuggestions}
            value={query}
            onChange={setQuery}
          />
          <button type="submit" className="search-controls__submit">{t("submit")}</button>
        </form>
      )}
      {searchMode === "simple" && nameSuggestionsError && (
        <p className="search-controls__notice" role="status">
          {t("suggestionsUnavailable", { message: nameSuggestionsError.message })}
        </p>
      )}
      {searchMode === "advanced" && (
        <AdvancedSearchForm nameSuggestions={nameSuggestions} />
      )}
    </section>
  );
}
