import { useTranslation } from "react-i18next";
import "../../locales/search.ts";
import { lazy, Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import SearchSourceToggle from "./SearchSourceToggle.tsx";
import NameAutocomplete from "./NameAutocomplete.tsx";
import type { SearchMode, SearchSource } from "./types.ts";
import { lazyParts } from "../../app/lazyPages.ts";
import "./SearchControls.css";
import { SinglePillGroup } from "../controls/PillGroup.tsx";

// D-097: the advanced search form (form kit, TanStack Form) loads in idle
// time after the first screen (preloadLikelyCode), or when the advanced mode
// is first shown, so Home and the simple search start without it.
const AdvancedSearchForm = lazy(lazyParts.advancedSearch);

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
        <SinglePillGroup
          className="search-controls__mode"
          pillClassName="search-controls__mode-button"
          label={t("typeGroup")}
          value={searchMode}
          onChange={setMode}
          pills={[
            { value: "simple", label: t("simple") },
            { value: "advanced", label: t("advanced") },
          ]}
        />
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
        <Suspense fallback={<p role="status">{t("loadingForm")}</p>}>
          <AdvancedSearchForm nameSuggestions={nameSuggestions} />
        </Suspense>
      )}
    </section>
  );
}
