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
  ["coffee", "culture", "Bookshop café: browse separately, then compare your finds over a flat white."],
  ["food_out", "nightlife", "Share tapas, then the bar next door. Whoever takes the last olive buys the first drink."],
  ["sport", "coffee", "Bouldering until your forearms burn, then cappuccino with shaky hands."],
  ["travel", "culture", "Regional train to the next town, one museum, one walk, last train back."],
  ["groceries", "home", "Hit the farmers' market together, then cook. Everyone brings a recipe."],
  ["groceries", "food_out", "Market in the morning, lunch at the stall with the longest queue."],
  ["sweets", "coffee", "Gelato hopping: three flavours, three opinions, one espresso to finish."],
  ["culture", "nightlife", "Late screening at the cinema, then a Negroni and an argument about the ending."],
  ["tech", "coffee", "A café with power sockets. Everyone brings their favourite gadget to show off."],
  ["sport", "food_out", "A run along the river first, ramen as the reward."],
  ["home", "culture", "Sunday flea market, hunting for that one picture frame."],
  ["travel", "food_out", "Street food tour through the neighbourhood neither of you has been to."],
  ["fashion", "coffee", "Second-hand shops with coffee in hand and mutual veto rights."],
  ["nightlife", "sweets", "A cocktail bar with a dessert menu. Two spoons, one plate."],
  ["wellness", "coffee", "Sauna in the afternoon, then coffee and quiet."],
  ["pets", "coffee", "Dog café. Even without a dog of your own."],
  ["culture", "sweets", "A reading at the literature house, cinnamon buns from the bakery around the corner first."],
  ["mobility", "culture", "Public transport into the unknown, first museum wins."],
];

const SINGLE_DATES: Record<Category, string> = {
  food_out: "A restaurant neither of you has tried. You order for each other.",
  groceries: "Shop and cook together. The shopping list is the conversation guide.",
  coffee: "Coffee crawl: three roasteries, three espressos, one verdict.",
  travel: "Day trip by train. Destination by coin toss.",
  culture: "Museum on a Thursday evening when it is empty. Debate afterwards.",
  sport: "A bouldering or running session, then something to eat.",
  tech: "An afternoon at the electronics store, just looking. Allegedly.",
  home: "Plant shop, then repotting together.",
  fashion: "Vintage shops, each picking one piece for the other.",
  nightlife: "A bar with a good menu, one drink, let's see where it goes.",
  mobility: "Bike ride to the edge of town with a picnic in the backpack.",
  wellness: "Thermal baths or sauna, then tea.",
  sweets: "Gelato, then a walk. A classic.",
  pets: "A walk with a dog. Borrowed or your own.",
  other: "Coffee and comparing receipts.",
};

export function suggestDate(shared: Category[]): string {
  for (const [a, b, text] of PAIR_DATES) {
    if (shared.includes(a) && shared.includes(b)) return text;
  }
  if (shared.length > 0) return SINGLE_DATES[shared[0]];
  return SINGLE_DATES.other;
}

const ICEBREAKERS: Record<Category, string[]> = {
  food_out: ["Which restaurant would you never leave if you had to pick one?", "Sharing plates or everyone their own gourmet?"],
  groceries: ["Shopping list or gut feeling at the supermarket?", "What is always in your basket, no matter what?"],
  coffee: ["Filter or espresso: the fundamental question.", "How many coffees a day are still socially acceptable?"],
  travel: ["Where did your last spontaneous train ride go?", "Do you pack the night before or a week ahead?"],
  culture: ["Last book you could not put down?", "Cinema alone: sad or luxury?"],
  sport: ["Which sport last properly wrecked you?", "Morning workouts or never before 6 pm?"],
  tech: ["Which gadget has honestly improved your life?", "Cable drawer of chaos: yes or no?"],
  home: ["How many plants are too many plants?", "Candles: decor or a way of life?"],
  fashion: ["Favourite piece you wear far too often?", "Second-hand or new, and why?"],
  nightlife: ["Signature drink?", "Last bar that positively surprised you?"],
  mobility: ["Bike, public transport or car: a matter of faith?", "Best train route you know?"],
  wellness: ["Sauna infusions: essential or torture?", "What is your most honest treat-yourself routine?"],
  sweets: ["Favourite gelato flavour, no excuses.", "Sweet for breakfast: yes, and?"],
  pets: ["Who lives with you and has fur?", "Cat or dog person, and why both?"],
  other: ["What was the strangest receipt of your week?"],
};

export function buildIcebreakers(shared: Category[], difference: TraitDifference, seed: string): string[] {
  const pool: string[] = [];
  for (const c of shared) pool.push(...ICEBREAKERS[c]);
  if (difference.delta >= 10) {
    pool.push(`Your biggest difference according to the receipt: ${difference.label}. Who is right?`);
  }
  pool.push("Which receipt from last week says the most about you?");
  pool.push("Who pays on the first date? Your profile answer does not count.");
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
  { value: "invite", label: "My treat." },
  { value: "split", label: "Split it, please." },
  { value: "asker", label: "Whoever asked pays." },
  { value: "coin", label: "Coin toss." },
  { value: "longest", label: "Whoever has the longer receipt." },
];

export function whoPaysLabel(value: string | null | undefined): string | null {
  return WHO_PAYS_OPTIONS.find((o) => o.value === value)?.label ?? null;
}
