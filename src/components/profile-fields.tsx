import { CATEGORY_LABELS, GUILTY_PLEASURE_OPTIONS } from "@/lib/categories";
import { WHO_PAYS_OPTIONS } from "@/lib/bon";

export const GENDER_OPTIONS = [
  { value: "woman", label: "Frau" },
  { value: "man", label: "Mann" },
  { value: "nonbinary", label: "Nicht-binär" },
];
export const LOOKING_OPTIONS = [
  { value: "women", label: "Frauen" },
  { value: "men", label: "Männer" },
  { value: "everyone", label: "Alle" },
];

export function RadioChips({
  name,
  options,
  defaultValue,
  allowNone,
}: {
  name: string;
  options: Array<{ value: string; label: string }>;
  defaultValue?: string | null;
  allowNone?: string;
}) {
  const all = allowNone ? [{ value: "", label: allowNone }, ...options] : options;
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {all.map((o) => (
        <label key={o.value} className="chip chip-choice has-checked:bg-ink has-checked:text-paper-bright">
          <input type="radio" name={name} value={o.value} defaultChecked={(defaultValue ?? "") === o.value} className="sr-only" />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function GuiltyPleasureChips({ defaultValue }: { defaultValue?: string | null }) {
  return (
    <RadioChips
      name="guiltyPleasure"
      allowNone="Keins zeigen"
      defaultValue={defaultValue}
      options={GUILTY_PLEASURE_OPTIONS.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
    />
  );
}

export function WhoPaysChips({ defaultValue }: { defaultValue?: string | null }) {
  return <RadioChips name="whoPays" allowNone="Keine Angabe" defaultValue={defaultValue} options={WHO_PAYS_OPTIONS} />;
}
