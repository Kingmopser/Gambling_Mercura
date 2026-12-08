import { TRAIT_KEYS, TRAIT_META, type Traits } from "@/lib/persona";

export function TraitBars({ traits, compact = false }: { traits: Traits; compact?: boolean }) {
  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      {TRAIT_KEYS.map((key) => {
        const meta = TRAIT_META[key];
        const v = traits[key];
        return (
          <div key={key} className="trait">
            <span className="text-left font-bold">{meta.low}</span>
            <span className="num text-muted">{v}</span>
            <span className="text-right font-bold">{meta.high}</span>
            <div className="trait-track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={meta.label}>
              <span className="trait-mark" style={{ left: `${v}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
