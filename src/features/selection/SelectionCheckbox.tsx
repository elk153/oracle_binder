import "./Selection.css";

type SelectionCheckboxProps = {
  checked: boolean;
  onChange: () => void;
  /** Short visible text, e.g. "Select copies". */
  label: string;
  /** Full text for screen readers, e.g. "Select all owned copies of Opt". */
  ariaLabel: string;
  /** Show only the box, e.g. beside a card name in a print box (D-082). */
  hideLabel?: boolean;
};

/** The checkbox that adds a card tile to the selection (D-079), beside the card name in a print box (D-082). */
export default function SelectionCheckbox({
  checked,
  onChange,
  label,
  ariaLabel,
  hideLabel = false,
}: SelectionCheckboxProps) {
  return (
    <label className={`selection-checkbox${hideLabel ? " selection-checkbox--box-only" : ""}`}>
      <input
        type="checkbox"
        className="selection-checkbox__input"
        checked={checked}
        onChange={onChange}
        aria-label={ariaLabel}
      />
      {!hideLabel && label}
    </label>
  );
}
