import { CATEGORY_KEYS, CATEGORY_LABELS, type Category } from "./categories";
import type { DerivedReceipt } from "./derive";

export const MIN_RECEIPTS = 3;

/** 0..100. Low end / high end per axis. */
export interface Traits {
  spontaneity: number; // planend (0) ... spontan (100)
  outgoing: number; // Homebody (0) ... unterwegs (100)
  indulgence: number; // sparsam (0) ... Genuss (100)
  variety: number; // Routine (0) ... Abwechslung (100)
}

export const TRAIT_KEYS = ["spontaneity", "outgoing", "indulgence", "variety"] as const;
export type TraitKey = (typeof TRAIT_KEYS)[number];

export const TRAIT_META: Record<TraitKey, { low: string; high: string; label: string }> = {
  spontaneity: { low: "planend", high: "spontan", label: "Spontan vs. planend" },
  outgoing: { low: "Homebody", high: "unterwegs", label: "Homebody vs. unterwegs" },
  indulgence: { low: "sparsam", high: "Genuss", label: "Genuss vs. sparsam" },
  variety: { low: "Routine", high: "Abwechslung", label: "Routine vs. Abwechslung" },
};

export interface Persona {
  label: string;
  tagline: string;
  traits: Traits;
  /** share of items per category, sums to 1 */
  categories: Partial<Record<Category, number>>;
  topCategories: Category[];
  receiptCount: number;
  /** 0..1, grows with receipts */
  confidence: number;
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const round = (n: number) => Math.round(n);

const OUT_CATEGORIES: Category[] = ["food_out", "coffee", "travel", "culture", "nightlife", "mobility", "sport", "sweets"];
const IN_CATEGORIES: Category[] = ["groceries", "home", "tech", "pets"];
const INDULGENT_CATEGORIES: Category[] = ["food_out", "nightlife", "fashion", "wellness", "sweets", "coffee", "travel"];
const QUICK_CATEGORIES: Category[] = ["coffee", "sweets", "nightlife", "mobility"];

function categoryShares(receipts: DerivedReceipt[]): Partial<Record<Category, number>> {
  const counts: Partial<Record<Category, number>> = {};
  let totalCount = 0;
  for (const r of receipts) {
    for (const [cat, stat] of Object.entries(r.categories) as Array<[Category, { count: number }]>) {
      counts[cat] = (counts[cat] ?? 0) + stat.count;
      totalCount += stat.count;
    }
  }
  const shares: Partial<Record<Category, number>> = {};
  if (totalCount === 0) return shares;
  for (const cat of CATEGORY_KEYS) {
    if (counts[cat]) shares[cat] = counts[cat]! / totalCount;
  }
  return shares;
}

function shareOf(shares: Partial<Record<Category, number>>, cats: Category[]): number {
  return cats.reduce((s, c) => s + (shares[c] ?? 0), 0);
}

function computeSpontaneity(receipts: DerivedReceipt[]): number {
  let score = 0;
  for (const r of receipts) {
    let s = 0;
    if (r.hourOfDay !== null) {
      if (r.hourOfDay >= 20 || r.hourOfDay < 7) s += 1.2;
      else if (r.hourOfDay >= 17) s += 0.4;
      else if (r.hourOfDay >= 9 && r.hourOfDay < 12) s -= 0.5;
    }
    if (r.weekday === 0 || r.weekday === 6) s += 0.4;
    if (r.itemCount <= 2) s += 0.8;
    else if (r.itemCount >= 7) s -= 1.2;
    else if (r.itemCount >= 5) s -= 0.5;
    if (QUICK_CATEGORIES.includes(r.merchantCategory)) s += 0.6;
    if (r.merchantCategory === "groceries" && r.itemCount >= 5) s -= 0.6;
    if (r.merchantCategory === "travel") s -= 0.8; // booked ahead
    if (r.merchantCategory === "home") s -= 0.4;
    score += s;
  }
  const avg = score / receipts.length; // roughly -3 .. +3
  return clamp(50 + avg * 16);
}

function computeOutgoing(shares: Partial<Record<Category, number>>): number {
  const out = shareOf(shares, OUT_CATEGORIES);
  const home = shareOf(shares, IN_CATEGORIES);
  const denom = out + home;
  if (denom === 0) return 50;
  return clamp(round((out / denom) * 100));
}

function computeIndulgence(receipts: DerivedReceipt[], shares: Partial<Record<Category, number>>): number {
  const totalAmount = receipts.reduce((s, r) => s + r.total, 0);
  const totalItems = receipts.reduce((s, r) => s + r.itemCount, 0);
  const avgItemPrice = totalItems ? totalAmount / totalItems : 0;
  // log scale: 2 EUR -> ~25, 8 EUR -> ~55, 30 EUR -> ~85
  const priceScore = clamp(25 + Math.log2(Math.max(avgItemPrice, 0.5) / 2) * 15);
  const indulgentShare = shareOf(shares, INDULGENT_CATEGORIES);
  const discountRate = totalItems ? receipts.reduce((s, r) => s + r.discountItems, 0) / totalItems : 0;
  const discounters = receipts.filter((r) => r.merchantCategory === "groceries" && r.discountItems > 0).length / receipts.length;
  const score = priceScore * 0.5 + indulgentShare * 100 * 0.4 + 50 * 0.1 - discountRate * 60 - discounters * 25;
  return clamp(round(score));
}

function computeVariety(receipts: DerivedReceipt[], shares: Partial<Record<Category, number>>): number {
  const present = Object.values(shares).filter((v): v is number => !!v && v > 0);
  if (present.length <= 1) return 10;
  const entropy = -present.reduce((s, p) => s + p * Math.log(p), 0);
  const maxEntropy = Math.log(Math.min(CATEGORY_KEYS.length - 1, Math.max(2, present.length)));
  const normalized = maxEntropy > 0 ? entropy / maxEntropy : 0;
  const distinctMerchantTypes = new Set(receipts.map((r) => r.merchantCategory)).size;
  const merchantSpread = Math.min(1, distinctMerchantTypes / Math.min(6, receipts.length));
  return clamp(round((normalized * 0.6 + merchantSpread * 0.4) * 100));
}

export const BASE_LABELS: Record<Category, string> = {
  food_out: "Gourmet",
  groceries: "Vorratsprofi",
  coffee: "Koffeinjunkie",
  travel: "Globetrotter",
  culture: "Kulturkopf",
  sport: "Sportskanone",
  tech: "Gadget-Nerd",
  home: "Nestbau-Profi",
  fashion: "Stilikone",
  nightlife: "Nachteule",
  mobility: "Pendelprofi",
  wellness: "Spa-Seele",
  sweets: "Naschkatze",
  pets: "Fellnasen-Fan",
  other: "Rätselbon",
};

const PREFIX: Record<TraitKey, { low: string; high: string }> = {
  spontaneity: { low: "Plan-", high: "Spontan-" },
  outgoing: { low: "Sofa-", high: "Stadt-" },
  indulgence: { low: "Spar-", high: "Luxus-" },
  variety: { low: "Stamm-", high: "Zufalls-" },
};

const TAGLINE_BY_CATEGORY: Record<Category, string> = {
  food_out: "Isst sich durch die Stadt und hat zu jedem Lokal eine Meinung.",
  groceries: "Der Kühlschrank ist immer voll, der Einkaufszettel abgehakt.",
  coffee: "Kennt die Baristas beim Vornamen und den Milchschaum nach Konsistenz.",
  travel: "Der nächste Bon hat wahrscheinlich eine andere Postleitzahl.",
  culture: "Bücher, Kino, Ausstellungen: der Bon ist ein Feuilleton.",
  sport: "Zwischen Boulderhalle und Laufschuhen bleibt wenig Kassenbon übrig.",
  tech: "Kabel, Gadgets, Zubehör. Alles bestens vernetzt.",
  home: "Baut sich ein Zuhause, in dem jede Kerze einen Platz hat.",
  fashion: "Der Kleiderschrank kennt keine Routine.",
  nightlife: "Die besten Bons entstehen nach 22 Uhr.",
  mobility: "Immer in Bewegung, selten länger an einem Ort.",
  wellness: "Gönnt sich und findet das völlig richtig.",
  sweets: "Jeder Bon endet mit etwas Süßem.",
  pets: "Mindestens ein Posten pro Bon gehört einem Vierbeiner.",
  other: "Die Belege erzählen eine Geschichte, nur noch nicht welche.",
};

function traitSentence(traits: Traits): string {
  const parts: string[] = [];
  parts.push(traits.spontaneity >= 55 ? "eher spontan" : "eher planend");
  parts.push(traits.outgoing >= 55 ? "viel unterwegs" : "gern zuhause");
  parts.push(traits.indulgence >= 55 ? "genießt" : "rechnet nach");
  parts.push(traits.variety >= 55 ? "liebt Abwechslung" : "mag Routine");
  return parts.join(", ") + ".";
}

function mostExtremeTrait(traits: Traits): { key: TraitKey; high: boolean } | null {
  let best: { key: TraitKey; dist: number; high: boolean } | null = null;
  for (const key of TRAIT_KEYS) {
    const v = traits[key];
    const dist = Math.abs(v - 50);
    if (dist >= 22 && (!best || dist > best.dist)) best = { key, dist, high: v > 50 };
  }
  return best ? { key: best.key, high: best.high } : null;
}

export function buildLabel(top: Category, traits: Traits): string {
  const base = BASE_LABELS[top];
  const extreme = mostExtremeTrait(traits);
  if (!extreme) return base;
  const prefix = extreme.high ? PREFIX[extreme.key].high : PREFIX[extreme.key].low;
  return `${prefix}${base}`;
}

export function computePersona(receipts: DerivedReceipt[]): Persona | null {
  if (receipts.length < MIN_RECEIPTS) return null;
  const shares = categoryShares(receipts);
  const traits: Traits = {
    spontaneity: round(computeSpontaneity(receipts)),
    outgoing: computeOutgoing(shares),
    indulgence: computeIndulgence(receipts, shares),
    variety: computeVariety(receipts, shares),
  };
  const ranked = (Object.entries(shares) as Array<[Category, number]>)
    .filter(([cat]) => cat !== "other")
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([cat]) => cat);
  const top = ranked[0] ?? "other";
  const label = buildLabel(top, traits);
  const tagline = `${TAGLINE_BY_CATEGORY[top]} ${traitSentence(traits)}`;
  const rounded: Partial<Record<Category, number>> = {};
  for (const [cat, v] of Object.entries(shares) as Array<[Category, number]>) {
    rounded[cat] = Math.round(v * 1000) / 1000;
  }
  return {
    label,
    tagline,
    traits,
    categories: rounded,
    topCategories: ranked.slice(0, 3),
    receiptCount: receipts.length,
    confidence: Math.min(1, Math.round((receipts.length / 12) * 100) / 100),
  };
}

export function categoryLabel(cat: Category): string {
  return CATEGORY_LABELS[cat];
}

export function personaFromJson(json: string | null | undefined): Persona | null {
  if (!json) return null;
  try {
    const p = JSON.parse(json) as Persona;
    if (!p || !p.traits || !p.label) return null;
    return p;
  } catch {
    return null;
  }
}
