import { describe, expect, it } from "vitest";
import { deriveReceipt, type DerivedReceipt } from "./derive";
import { findTemplate, templateToReceipt } from "./mercura/mock-data";
import { computePersona, MIN_RECEIPTS } from "./persona";

const now = new Date("2026-12-08T12:00:00Z");
const derived = (ids: string[]): DerivedReceipt[] =>
  ids.map((id) => {
    const r = deriveReceipt(templateToReceipt(findTemplate(id), now));
    if (r.kind !== "ok") throw new Error(`fixture ${id} discarded`);
    return r.data;
  });

describe("computePersona", () => {
  it("needs at least three receipts", () => {
    expect(computePersona(derived(["osteria", "ramen"]))).toBeNull();
    expect(MIN_RECEIPTS).toBe(3);
    expect(computePersona(derived(["osteria", "ramen", "lieferando"]))).not.toBeNull();
  });

  it("is deterministic", () => {
    const a = computePersona(derived(["osteria", "ramen", "bar", "cafe-flat-white"]));
    const b = computePersona(derived(["osteria", "ramen", "bar", "cafe-flat-white"]));
    expect(a).toEqual(b);
  });

  it("labels a restaurant heavy profile as Gourmet", () => {
    const p = computePersona(derived(["osteria", "ramen", "lieferando", "biergarten"]))!;
    expect(p.label).toContain("Gourmet");
    expect(p.topCategories[0]).toBe("food_out");
    expect(p.traits.outgoing).toBeGreaterThan(60);
  });

  it("labels a grocery and home profile as planning homebody", () => {
    const p = computePersona(derived(["rewe-week", "aldi-saver", "ikea", "alnatura", "bauhaus"]))!;
    expect(p.traits.outgoing).toBeLessThan(40);
    expect(p.traits.spontaneity).toBeLessThan(45);
    expect(["groceries", "home"]).toContain(p.topCategories[0]);
  });

  it("rates a discounter shopper as frugal and a bar hopper as indulgent", () => {
    const frugal = computePersona(derived(["aldi-saver", "rewe-week", "edeka-small", "humana"]))!;
    const fancy = computePersona(derived(["bar", "osteria", "douglas", "zara"]))!;
    expect(frugal.traits.indulgence).toBeLessThan(fancy.traits.indulgence);
  });

  it("scores variety higher for mixed receipts", () => {
    const routine = computePersona(derived(["cafe-flat-white", "cafe-cold-brew", "baeckerei"]))!;
    const varied = computePersona(derived(["cafe-flat-white", "thalia-books", "decathlon", "ikea", "zara", "db-ice"]))!;
    expect(varied.traits.variety).toBeGreaterThan(routine.traits.variety);
  });

  it("grows confidence with more receipts and keeps traits in range", () => {
    const few = computePersona(derived(["osteria", "ramen", "bar"]))!;
    const many = computePersona(derived(["osteria", "ramen", "bar", "kino", "mvg", "eis", "thalia-books", "dm"]))!;
    expect(many.confidence).toBeGreaterThan(few.confidence);
    for (const v of Object.values(many.traits)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
    const sum = Object.values(many.categories).reduce((s, v) => s + (v ?? 0), 0);
    expect(sum).toBeCloseTo(1, 1);
  });
});
