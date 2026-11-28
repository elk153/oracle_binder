import { useTranslation } from "react-i18next";
import "../../locales/search.ts";
import type { SearchSource } from "./types.ts";
import "./SearchSourceToggle.css";

type SearchSourceToggleProps = {
  value: SearchSource;
  onToggle: () => void;
};

export default function SearchSourceToggle({
  value,
  onToggle,
}: SearchSourceToggleProps) {
  const isCollection = value === "collection";
  const { t } = useTranslation("search");

  return (
    <button
      type="button"
      className="search-source-toggle"
      role="switch"
      aria-checked={isCollection}
      aria-label={t("source.label")}
      title={t("source.title", {
        source: isCollection ? t("source.personalCollection") : t("source.scryfall"),
      })}
      onClick={onToggle}
    >
      <span className="search-source-toggle__label">
        {isCollection ? t("source.collection") : t("source.scryfall")}
      </span>
      <span className="search-source-toggle__track" aria-hidden="true">
        <span className="search-source-toggle__thumb" />
      </span>
    </button>
  );
}
