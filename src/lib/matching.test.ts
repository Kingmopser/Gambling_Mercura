import { describe, expect, it } from "vitest";
import { buildMatchBon, suggestDate } from "./bon";
import { deriveReceipt, type DerivedReceipt } from "./derive";
import { findTemplate, templateToReceipt } from "./mercura/mock-data";
import { rankCandidates, sharedCategories, similarityScore } from "./matching";
import { computePersona, type Persona } from "./persona";

const now = new Date("2026-12-08T12:00:00Z");
const persona = (ids: string[]): Persona => {
  const list: DerivedReceipt[] = ids.map((id) => {
    const r = deriveReceipt(templateToReceipt(findTemplate(id), now));
    if (r.kind !== "ok") throw new Error(id);
    return r.data;
  });
  return computePersona(list)!;
};

const foodie = persona(["osteria", "ramen", "lieferando", "bar", "cafe-flat-white"]);
const foodie2 = persona(["osteria", "biergarten", "lieferando", "cafe-cold-brew", "eis"]);
const homebody = persona(["rewe-week", "aldi-saver", "ikea", "bauhaus", "alnatura"]);
const bookworm = persona(["thalia-books", "cafe-flat-white", "pinakothek", "kino", "cafe-cold-brew"]);

describe("similarityScore", () => {
  it("is 100 for identical personas and symmetric", () => {
    expect(similarityScore(foodie, foodie)).toBe(100);
    expect(similarityScore(foodie, homebody)).toBe(similarityScore(homebody, foodie));
  });
  it("ranks similar lifestyles higher", () => {
    expect(similarityScore(foodie, foodie2)).toBeGreaterThan(similarityScore(foodie, homebody));
  });
  it("stays within 0..100", () => {
    const s = similarityScore(foodie, homebody);
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(100);
  });
});

describe("rankCandidates", () => {
  it("sorts by score descending", () => {
    const ranked = rankCandidates(foodie, [
      { id: "home", persona: homebody },
      { id: "food", persona: foodie2 },
      { id: "book", persona: bookworm },
    ]);
    expect(ranked[0].id).toBe("food");
    expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[1].score);
    expect(ranked[1].score).toBeGreaterThanOrEqual(ranked[2].score);
  });
});

describe("match bon", () => {
  it("finds shared categories and a fitting date", () => {
    const shared = sharedCategories(bookworm, foodie);
    expect(shared).toContain("coffee");
    expect(suggestDate(["coffee", "culture"])).toMatch(/Buchladen/);
  });
  it("builds a complete bon deterministically", () => {
    const a = buildMatchBon({ name: "Mia", persona: foodie }, { name: "Jo", persona: foodie2 }, "seed-1");
    const b = buildMatchBon({ name: "Mia", persona: foodie }, { name: "Jo", persona: foodie2 }, "seed-1");
    expect(a).toEqual(b);
    expect(a.percentage).toBeGreaterThan(50);
    expect(a.icebreakers).toHaveLength(3);
    expect(new Set(a.icebreakers).size).toBe(3);
    expect(a.difference.label).toBeTruthy();
    expect(a.dateSuggestion.length).toBeGreaterThan(10);
  });
});
