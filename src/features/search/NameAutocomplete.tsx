import { useTranslation } from "react-i18next";
import "../../locales/search.ts";
import { useId, useMemo } from "react";

type NameAutocompleteProps = {
  label: string;
  placeholder?: string;
  names: readonly string[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Marks the input invalid (D-096: the Set field's unknown-set message). */
  invalid?: boolean;
};

export default function NameAutocomplete({
  label,
  placeholder,
  names,
  value,
  onChange,
  onBlur,
  invalid,
}: NameAutocompleteProps) {
  const { t } = useTranslation("search");
  const listId = `name-suggestions-${useId()}`;
  const suggestions = useMemo(() => {
    const query = value.trim().toLocaleLowerCase();
    if (query.length < 4) return [];

    const matches: string[] = [];
    const seen = new Set<string>();
    for (const name of names) {
      if (!seen.has(name) && name.toLocaleLowerCase().includes(query)) {
        seen.add(name);
        matches.push(name);
        if (matches.length === 20) break;
      }
    }
    return matches;
  }, [names, value]);

  return (
    <div className="field name-autocomplete">
      <label htmlFor={listId}>{label}</label>
      <input
        id={listId}
        className="field__input"
        type="search"
        list={`${listId}-options`}
        placeholder={placeholder ?? t("namePlaceholder")}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        autoComplete="off"
      />
      <datalist id={`${listId}-options`}>
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </div>
  );
}
