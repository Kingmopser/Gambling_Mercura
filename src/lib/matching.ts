import { CATEGORY_KEYS, CATEGORY_LABELS, type Category } from "./categories";
import { TRAIT_KEYS, TRAIT_META, type Persona, type TraitKey } from "./persona";

export function traitSimilarity(a: Persona, b: Persona): number {
  let sum = 0;
  for (const k of TRAIT_KEYS) {
    const d = a.traits[k] - b.traits[k];
    sum += d * d;
  }
  const maxDist = Math.sqrt(TRAIT_KEYS.length * 100 * 100);
  return 1 - Math.sqrt(sum) / maxDist;
}

export function categorySimilarity(a: Persona, b: Persona): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const c of CATEGORY_KEYS) {
    const x = a.categories[c] ?? 0;
    const y = b.categories[c] ?? 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** 0..100 */
export function similarityScore(a: Persona, b: Persona): number {
  const score = 0.65 * traitSimilarity(a, b) + 0.35 * categorySimilarity(a, b);
  return Math.round(score * 100);
}

export function sharedCategories(a: Persona, b: Persona, threshold = 0.08): Category[] {
  const shared: Array<[Category, number]> = [];
  for (const c of CATEGORY_KEYS) {
    if (c === "other") continue;
    const x = a.categories[c] ?? 0;
    const y = b.categories[c] ?? 0;
    if (x >= threshold && y >= threshold) shared.push([c, Math.min(x, y)]);
  }
  return shared.sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0])).map(([c]) => c);
}

export interface TraitDifference {
  key: TraitKey;
  label: string;
  delta: number;
  description: string;
}

export function biggestDifference(a: Persona, b: Persona, nameA: string, nameB: string): TraitDifference {
  let best: TraitKey = TRAIT_KEYS[0];
  let bestDelta = -1;
  for (const k of TRAIT_KEYS) {
    const d = Math.abs(a.traits[k] - b.traits[k]);
    if (d > bestDelta) {
      bestDelta = d;
      best = k;
    }
  }
  const meta = TRAIT_META[best];
  const aHigh = a.traits[best] >= b.traits[best];
  const description =
    bestDelta < 10
      ? `Fast gleich auf bei „${meta.label}“. Kaum Wechselgeld.`
      : `${aHigh ? nameA : nameB} ist ${meta.high}, ${aHigh ? nameB : nameA} eher ${meta.low}.`;
  return { key: best, label: meta.label, delta: bestDelta, description };
}

/** Sort candidates by similarity, highest first. Stable for equal scores. */
export function rankCandidates<T extends { id: string; persona: Persona }>(me: Persona, candidates: T[]): Array<T & { score: number }> {
  return candidates
    .map((c) => ({ ...c, score: similarityScore(me, c.persona) }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export function labelFor(cat: Category): string {
  return CATEGORY_LABELS[cat];
}
