import { describe, expect, it } from "vitest";
import { categorizeItem, categorizeMerchant, detectSensitive, isDiscountItem } from "./categories";
import { deriveReceipt } from "./derive";
import { findTemplate, templateToReceipt } from "./mercura/mock-data";

describe("categorizeMerchant", () => {
  it("maps known merchants", () => {
    expect(categorizeMerchant("REWE Markt GmbH")).toBe("groceries");
    expect(categorizeMerchant("L'Osteria")).toBe("food_out");
    expect(categorizeMerchant("Thalia Buchhandlung")).toBe("culture");
    expect(categorizeMerchant("DB Fernverkehr AG")).toBe("travel");
    expect(categorizeMerchant("Zephyr Bar")).toBe("nightlife");
    expect(categorizeMerchant("IKEA Deutschland")).toBe("home");
  });
  it("falls back to other", () => {
    expect(categorizeMerchant("Xyzzy Handels KG")).toBe("other");
  });
});

describe("categorizeItem", () => {
  it("overrides merchant category by item keywords", () => {
    expect(categorizeItem("Kaffee to go", "mobility")).toBe("coffee");
    expect(categorizeItem("Duftkerze", "groceries")).toBe("home");
    expect(categorizeItem("Maß Helles", "food_out")).toBe("nightlife");
  });
  it("keeps fallback when nothing matches", () => {
    expect(categorizeItem("Artikel 4711", "tech")).toBe("tech");
  });
  it("detects discount items", () => {
    expect(isDiscountItem("Hackfleisch Aktion")).toBe(true);
    expect(isDiscountItem("ja! Spaghetti")).toBe(true);
    expect(isDiscountItem("Tomaten")).toBe(false);
  });
});

describe("detectSensitive", () => {
  it("flags pharmacies, doctors, donations, parties, religion", () => {
    expect(detectSensitive("Rosen-Apotheke")).toBe("pharmacy");
    expect(detectSensitive("Zahnarzt Dr. Müller")).toBe("medical");
    expect(detectSensitive("Spende DKMS")).toBe("donation");
    expect(detectSensitive("Mitgliedsbeitrag SPD")).toBe("political");
    expect(detectSensitive("Kirchensteuer")).toBe("religious");
  });
  it("ignores normal merchants", () => {
    expect(detectSensitive("Starbucks")).toBeNull();
    expect(detectSensitive("Bäckerei Rischart")).toBeNull();
  });
});

describe("deriveReceipt", () => {
  it("discards sensitive receipts entirely", () => {
    const r = deriveReceipt(templateToReceipt(findTemplate("apotheke")));
    expect(r.kind).toBe("discarded");
    if (r.kind === "discarded") expect(r.reason).toBe("pharmacy");
    const d = deriveReceipt(templateToReceipt(findTemplate("spende")));
    expect(d.kind).toBe("discarded");
  });
  it("keeps only aggregated data", () => {
    const r = deriveReceipt(templateToReceipt(findTemplate("osteria")));
    expect(r.kind).toBe("ok");
    if (r.kind !== "ok") return;
    expect(r.data.merchantCategory).toBe("food_out");
    expect(r.data.categories.food_out?.count).toBeGreaterThan(0);
    expect(r.data.categories.nightlife?.count).toBe(2); // wine
    expect(r.data.categories.coffee?.count).toBe(2); // espresso
    expect(r.data.hourOfDay).toBe(20);
    expect(JSON.stringify(r.data)).not.toContain("Osteria");
    expect(JSON.stringify(r.data)).not.toContain("Pizza");
  });
  it("ignores refunds and deposits", () => {
    const r = deriveReceipt(templateToReceipt(findTemplate("rewe-week")));
    expect(r.kind).toBe("ok");
    if (r.kind !== "ok") return;
    expect(r.data.total).toBeGreaterThan(0);
    expect(r.data.discountItems).toBe(1); // ja! Spaghetti
  });
});
