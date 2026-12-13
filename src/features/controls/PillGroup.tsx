import * as ToggleGroup from "@radix-ui/react-toggle-group";
import type { ReactNode } from "react";

/**
 * D-096: the app's pill groups (filters, view switches, preferences) on
 * Radix ToggleGroup. One Tab stop per group and the arrow keys move between
 * pills (roving focus); a pill that is on has `data-state="on"`, which the
 * styles use. A single-choice group is announced as radio buttons, a
 * multiple-choice group as toggle buttons.
 */
export type Pill<TValue extends string> = {
  value: TValue;
  label: ReactNode;
  /** Accessible name when the label is short (a code, a symbol). */
  ariaLabel?: string;
  title?: string;
  lang?: string;
  describedBy?: string;
};

type GroupProps<TValue extends string> = {
  pills: readonly Pill<TValue>[];
  className?: string;
  pillClassName?: string;
  /** The group's name: a text, or the id of a visible heading. */
  label?: string;
  labelledBy?: string;
};

function PillItems<TValue extends string>({
  pills,
  pillClassName,
}: Pick<GroupProps<TValue>, "pills" | "pillClassName">) {
  return pills.map((pill) => (
    <ToggleGroup.Item
      key={pill.value}
      value={pill.value}
      className={pillClassName}
      aria-label={pill.ariaLabel}
      title={pill.title}
      lang={pill.lang}
      aria-describedby={pill.describedBy}
    >
      {pill.label}
    </ToggleGroup.Item>
  ));
}

/** One pill is always on: pressing it again keeps it on. */
export function SinglePillGroup<TValue extends string>({
  value,
  onChange,
  pills,
  className,
  pillClassName,
  label,
  labelledBy,
}: GroupProps<TValue> & { value: TValue; onChange: (value: TValue) => void }) {
  return (
    <ToggleGroup.Root
      type="single"
      className={className}
      aria-label={label}
      aria-labelledby={labelledBy}
      value={value}
      onValueChange={(next) => {
        // "" when the pill that is on is pressed again: keep it.
        const pill = pills.find((candidate) => candidate.value === next);
        if (pill) onChange(pill.value);
      }}
    >
      <PillItems pills={pills} pillClassName={pillClassName} />
    </ToggleGroup.Root>
  );
}

/** Any number of pills on; `onToggle` gets the pill that was pressed. */
export function MultiPillGroup<TValue extends string>({
  values,
  onToggle,
  pills,
  className,
  pillClassName,
  label,
  labelledBy,
}: GroupProps<TValue> & { values: readonly TValue[]; onToggle: (value: TValue) => void }) {
  return (
    <ToggleGroup.Root
      type="multiple"
      className={className}
      aria-label={label}
      aria-labelledby={labelledBy}
      value={[...values]}
      onValueChange={(next) => {
        const changed =
          next.find((value) => !values.some((current) => current === value)) ??
          values.find((value) => !next.includes(value));
        const pill = pills.find((candidate) => candidate.value === changed);
        if (pill) onToggle(pill.value);
      }}
    >
      <PillItems pills={pills} pillClassName={pillClassName} />
    </ToggleGroup.Root>
  );
}
