import { CATEGORY_LABELS, type Category } from "@/lib/categories";
import { TRAIT_KEYS, TRAIT_META, type Persona } from "@/lib/persona";
import { Barcode } from "./barcode";

function traitLine(key: (typeof TRAIT_KEYS)[number], value: number): { name: string; amount: string } {
  const meta = TRAIT_META[key];
  const high = value >= 50;
  const strength = Math.abs(value - 50) * 2; // 0..100
  return { name: high ? meta.high : meta.low, amount: `${strength.toString().padStart(3, " ")} %` };
}

export function PersonaBon({
  persona,
  name,
  guiltyPleasure,
  date = new Date(),
  id = "receipts",
}: {
  persona: Persona;
  name: string;
  guiltyPleasure?: string | null;
  date?: Date;
  id?: string;
}) {
  const stamp = date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  return (
    <article className="bon" aria-label={`Receipt persona of ${name}`}>
      <div className="bon-title text-lg">Receipt Persona</div>
      <div className="text-center bon-muted">{name.toUpperCase()}</div>
      <div className="text-center bon-muted">
        {stamp} · {persona.receiptCount} receipts
      </div>
      <hr className="bon-rule" />
      {TRAIT_KEYS.map((key) => {
        const line = traitLine(key, persona.traits[key]);
        return (
          <div className="bon-row" key={key}>
            <span>{line.name.toUpperCase()}</span>
            <span>{line.amount}</span>
          </div>
        );
      })}
      <hr className="bon-rule" />
      {persona.topCategories.map((cat: Category) => (
        <div className="bon-row" key={cat}>
          <span>{CATEGORY_LABELS[cat].toUpperCase()}</span>
          <span>{Math.round((persona.categories[cat] ?? 0) * 100)} %</span>
        </div>
      ))}
      {guiltyPleasure && (
        <div className="bon-row text-signal">
          <span>GUILTY PLEASURE</span>
          <span>{CATEGORY_LABELS[guiltyPleasure as Category] ?? guiltyPleasure}</span>
        </div>
      )}
      <hr className="bon-rule" />
      <div className="bon-row text-xl font-black">
        <span>TOTAL</span>
        <span className="font-sans">{persona.label}</span>
      </div>
      <p className="mt-2 text-sm text-ink-soft font-sans">{persona.tagline}</p>
      <div className="bon-row mt-2 bon-muted">
        <span>ACCURACY</span>
        <span>{Math.round(persona.confidence * 100)} %</span>
      </div>
      <hr className="bon-rule" />
      <Barcode value={`${id}:${persona.label}:${persona.receiptCount}`} />
      <div className="text-center bon-muted mt-1">Just for fun, not a psychological assessment.</div>
    </article>
  );
}
