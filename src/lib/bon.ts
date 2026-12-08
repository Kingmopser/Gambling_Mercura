import { CATEGORY_LABELS, type Category } from "./categories";
import { biggestDifference, sharedCategories, similarityScore, type TraitDifference } from "./matching";
import type { Persona } from "./persona";

export interface MatchBon {
  percentage: number;
  shared: Category[];
  difference: TraitDifference;
  dateSuggestion: string;
  icebreakers: string[];
  names: [string, string];
}

const PAIR_DATES: Array<[Category, Category, string]> = [
  ["coffee", "culture", "Buchladen-Café: erst getrennt stöbern, dann die Funde beim Flat White vergleichen."],
  ["food_out", "nightlife", "Tapas teilen, dann in die Bar nebenan. Wer die letzte Olive nimmt, zahlt den ersten Drink."],
  ["sport", "coffee", "Bouldern, bis die Unterarme brennen, danach Cappuccino mit zittrigen Händen."],
  ["travel", "culture", "Regionalbahn in die nächste Stadt, ein Museum, ein Spaziergang, letzter Zug zurück."],
  ["groceries", "home", "Zusammen über den Wochenmarkt, dann kochen. Jeder bringt ein Rezept mit."],
  ["groceries", "food_out", "Markt am Vormittag, Mittagessen beim Stand mit der längsten Schlange."],
  ["sweets", "coffee", "Eisdielen-Hopping: drei Sorten, drei Meinungen, ein Espresso zum Schluss."],
  ["culture", "nightlife", "Spätvorstellung im Kino, danach Negroni und Streit über das Ende."],
  ["tech", "coffee", "Café mit Steckdosen. Jeder bringt sein Lieblings-Gadget zum Angeben mit."],
  ["sport", "food_out", "Erst eine Runde um die Isar, dann Ramen als Belohnung."],
  ["home", "culture", "Flohmarkt am Sonntag, auf der Suche nach dem einen Bilderrahmen."],
  ["travel", "food_out", "Streetfood-Tour durch das Viertel, in dem ihr beide noch nie wart."],
  ["fashion", "coffee", "Second-Hand-Läden abklappern, mit Kaffee in der Hand und Veto-Recht."],
  ["nightlife", "sweets", "Cocktailbar mit Dessertkarte. Zwei Löffel, ein Teller."],
  ["wellness", "coffee", "Sauna am Nachmittag, danach Kaffee und Ruhe."],
  ["pets", "coffee", "Hunde-Café. Auch ohne eigenen Hund."],
  ["culture", "sweets", "Lesung im Literaturhaus, davor Franzbrötchen von der Bäckerei um die Ecke."],
  ["mobility", "culture", "Mit dem Deutschlandticket ins Blaue, erstes Museum gewinnt."],
];

const SINGLE_DATES: Record<Category, string> = {
  food_out: "Ein Lokal, in dem noch keiner von euch war. Bestellt wird für den anderen.",
  groceries: "Gemeinsam einkaufen und kochen. Der Einkaufszettel ist der Gesprächsleitfaden.",
  coffee: "Kaffee-Crawl: drei Röstereien, drei Espressi, ein Urteil.",
  travel: "Tagesausflug mit dem Zug. Ziel per Münzwurf.",
  culture: "Museum am Donnerstagabend, wenn es leer ist. Danach Debatte.",
  sport: "Eine Runde Bouldern oder Laufen, danach etwas zu essen.",
  tech: "Ein Nachmittag im Elektronikmarkt, nur gucken. Angeblich.",
  home: "Pflanzenladen, dann gemeinsam umtopfen.",
  fashion: "Vintage-Läden, jeder sucht ein Teil für den anderen aus.",
  nightlife: "Eine Bar mit guter Karte, ein Drink, mal sehen, was dann kommt.",
  mobility: "Fahrradtour an den Stadtrand mit Picknick im Rucksack.",
  wellness: "Therme oder Sauna, danach Tee.",
  sweets: "Eisdiele, dann Spaziergang. Klassiker.",
  pets: "Spaziergang mit Hund. Geliehen oder eigener.",
  other: "Kaffee trinken und Belege vergleichen.",
};

export function suggestDate(shared: Category[]): string {
  for (const [a, b, text] of PAIR_DATES) {
    if (shared.includes(a) && shared.includes(b)) return text;
  }
  if (shared.length > 0) return SINGLE_DATES[shared[0]];
  return SINGLE_DATES.other;
}

const ICEBREAKERS: Record<Category, string[]> = {
  food_out: ["Welches Lokal würdest du nie wieder verlassen, wenn du müsstest?", "Teller teilen oder jeder sein eigener Gourmet?"],
  groceries: ["Einkaufszettel oder Bauchgefühl im Supermarkt?", "Was liegt bei dir immer im Einkaufskorb, egal was?"],
  coffee: ["Filterkaffee oder Espresso: Grundsatzfrage.", "Wie viele Kaffees am Tag sind noch sozial verträglich?"],
  travel: ["Wohin ging die letzte spontane Zugfahrt?", "Packst du am Abend vorher oder eine Woche vorher?"],
  culture: ["Letztes Buch, das du nicht aus der Hand legen konntest?", "Kino allein: traurig oder Luxus?"],
  sport: ["Welcher Sport hat dich zuletzt richtig fertig gemacht?", "Morgens trainieren oder niemals vor 18 Uhr?"],
  tech: ["Welches Gadget hat dein Leben ehrlich verbessert?", "Kabelsalat-Schublade: ja oder nein?"],
  home: ["Wie viele Pflanzen sind zu viele Pflanzen?", "Kerzen: Deko oder Lebenseinstellung?"],
  fashion: ["Lieblingsstück, das du zu oft trägst?", "Second Hand oder neu, und warum?"],
  nightlife: ["Signature Drink?", "Letzte Bar, die dich positiv überrascht hat?"],
  mobility: ["Fahrrad, Öffis oder Auto: Glaubensfrage?", "Beste Zugstrecke, die du kennst?"],
  wellness: ["Sauna-Aufguss: Pflicht oder Folter?", "Was ist dein ehrlichstes Verwöhnprogramm?"],
  sweets: ["Lieblingseissorte, keine Ausreden.", "Süß zum Frühstück: Ja, und?"],
  pets: ["Wer wohnt bei dir und hat Fell?", "Katzen- oder Hundemensch, und warum beides?"],
  other: ["Was war der seltsamste Beleg der letzten Woche?"],
};

export function buildIcebreakers(shared: Category[], difference: TraitDifference, seed: string): string[] {
  const pool: string[] = [];
  for (const c of shared) pool.push(...ICEBREAKERS[c]);
  if (difference.delta >= 10) {
    pool.push(`Euer größter Unterschied laut Bon: ${difference.label}. Wer hat recht?`);
  }
  pool.push("Welcher Beleg der letzten Woche erzählt am meisten über dich?");
  pool.push("Wer zahlt beim ersten Date? Deine Profil-Antwort zählt nicht.");
  // Deterministic pick based on seed so a match always sees the same three.
  const hash = Array.from(seed).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const picked: string[] = [];
  const used = new Set<number>();
  let i = hash % pool.length;
  while (picked.length < 3 && used.size < pool.length) {
    if (!used.has(i)) {
      used.add(i);
      picked.push(pool[i]);
    }
    i = (i + 1) % pool.length;
  }
  return picked;
}

export function buildMatchBon(a: { name: string; persona: Persona }, b: { name: string; persona: Persona }, seed: string): MatchBon {
  const shared = sharedCategories(a.persona, b.persona);
  const difference = biggestDifference(a.persona, b.persona, a.name, b.name);
  return {
    percentage: similarityScore(a.persona, b.persona),
    shared,
    difference,
    dateSuggestion: suggestDate(shared),
    icebreakers: buildIcebreakers(shared, difference, seed),
    names: [a.name, b.name],
  };
}

export function categoryLabels(cats: Category[]): string[] {
  return cats.map((c) => CATEGORY_LABELS[c]);
}

export const WHO_PAYS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "invite", label: "Ich lade ein." },
  { value: "split", label: "Getrennt, bitte." },
  { value: "asker", label: "Wer fragt, zahlt." },
  { value: "coin", label: "Münze werfen." },
  { value: "longest", label: "Wer den längeren Bon hat." },
];

export function whoPaysLabel(value: string | null | undefined): string | null {
  return WHO_PAYS_OPTIONS.find((o) => o.value === value)?.label ?? null;
}
