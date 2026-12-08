import {
  categorizeItem,
  categorizeMerchant,
  detectSensitive,
  isDiscountItem,
  type Category,
  type SensitiveReason,
} from "./categories";
import type { ParsedReceipt } from "./mercura/types";

export interface CategoryStat {
  count: number;
  amount: number;
}

/**
 * What we keep from a receipt. No item names, no merchant name, no address,
 * no payment details. Enough for the persona, nothing else.
 */
export interface DerivedReceipt {
  purchasedAt: string | null;
  hourOfDay: number | null;
  weekday: number | null; // 0 = Sunday
  itemCount: number;
  total: number;
  merchantCategory: Category;
  categories: Partial<Record<Category, CategoryStat>>;
  discountItems: number;
}

export type DeriveResult =
  | { kind: "ok"; data: DerivedReceipt }
  | { kind: "discarded"; reason: SensitiveReason };

export const SENSITIVE_REASON_LABEL: Record<SensitiveReason, string> = {
  pharmacy: "pharmacy",
  medical: "medical practice",
  donation: "donation",
  political: "political party",
  religious: "religious institution",
};

export function deriveReceipt(parsed: ParsedReceipt): DeriveResult {
  const merchantText = `${parsed.merchant.name} ${parsed.merchant.address ?? ""}`;
  const merchantSensitive = detectSensitive(merchantText);
  if (merchantSensitive) return { kind: "discarded", reason: merchantSensitive };

  const merchantCategory = categorizeMerchant(parsed.merchant.name);
  const categories: Partial<Record<Category, CategoryStat>> = {};
  let itemCount = 0;
  let total = 0;
  let discountItems = 0;

  for (const item of parsed.items) {
    // Individual sensitive items are dropped silently.
    if (detectSensitive(item.description)) continue;
    if (item.total <= 0) continue; // deposit refunds, vouchers
    const cat = categorizeItem(item.description, merchantCategory);
    const stat = (categories[cat] ??= { count: 0, amount: 0 });
    stat.count += Math.max(1, Math.round(item.quantity));
    stat.amount += item.total;
    itemCount += Math.max(1, Math.round(item.quantity));
    total += item.total;
    if (isDiscountItem(item.description)) discountItems += 1;
  }

  if (itemCount === 0) {
    // Nothing usable: treat as a pure merchant-level receipt.
    categories[merchantCategory] = { count: 1, amount: Math.max(0, parsed.total) };
    itemCount = 1;
    total = Math.max(0, parsed.total);
  }

  for (const stat of Object.values(categories)) {
    if (stat) stat.amount = Math.round(stat.amount * 100) / 100;
  }

  let hourOfDay: number | null = null;
  let weekday: number | null = null;
  if (parsed.purchasedAt) {
    const d = new Date(parsed.purchasedAt);
    if (!Number.isNaN(d.getTime())) {
      hourOfDay = d.getHours();
      weekday = d.getDay();
    }
  }

  return {
    kind: "ok",
    data: {
      purchasedAt: parsed.purchasedAt,
      hourOfDay,
      weekday,
      itemCount,
      total: Math.round(total * 100) / 100,
      merchantCategory,
      categories,
      discountItems,
    },
  };
}
