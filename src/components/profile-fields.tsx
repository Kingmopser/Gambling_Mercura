import { CATEGORY_LABELS, GUILTY_PLEASURE_OPTIONS } from "@/lib/categories";
import { WHO_PAYS_OPTIONS } from "@/lib/bon";

export const GENDER_OPTIONS = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "nonbinary", label: "Non-binary" },
];
export const LOOKING_OPTIONS = [
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "everyone", label: "Everyone" },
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
        <label key={o.value} className="chip chip-choice">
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
      allowNone="Show none"
      defaultValue={defaultValue}
      options={GUILTY_PLEASURE_OPTIONS.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
    />
  );
}

export function WhoPaysChips({ defaultValue }: { defaultValue?: string | null }) {
  return <RadioChips name="whoPays" allowNone="Rather not say" defaultValue={defaultValue} options={WHO_PAYS_OPTIONS} />;
}
