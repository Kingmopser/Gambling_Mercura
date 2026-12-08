import { readFile } from "node:fs/promises";
import { prisma } from "./db";
import { deriveReceipt, SENSITIVE_REASON_LABEL, type DerivedReceipt } from "./derive";
import { deleteReceiptTemp } from "./files";
import { parseReceipt } from "./mercura";
import { computePersona, personaFromJson, type Persona } from "./persona";
import type { Category } from "./categories";

export type ReceiptStatus = "UPLOADED" | "PARSING" | "DONE" | "ERROR" | "DISCARDED";

type ReceiptRow = {
  purchasedAt: Date | null;
  hourOfDay: number | null;
  weekday: number | null;
  itemCount: number | null;
  total: number | null;
  merchantCategory: string | null;
  categoriesJson: string | null;
  discountItems: number;
};

export function rowToDerived(r: ReceiptRow): DerivedReceipt {
  return {
    purchasedAt: r.purchasedAt?.toISOString() ?? null,
    hourOfDay: r.hourOfDay,
    weekday: r.weekday,
    itemCount: r.itemCount ?? 1,
    total: r.total ?? 0,
    merchantCategory: (r.merchantCategory ?? "other") as Category,
    categories: r.categoriesJson ? JSON.parse(r.categoriesJson) : {},
    discountItems: r.discountItems,
  };
}

/** Recomputes the persona from all finished receipts and records a snapshot. */
export async function refreshPersona(userId: string): Promise<Persona | null> {
  const rows = await prisma.receipt.findMany({ where: { userId, status: "DONE" }, orderBy: { createdAt: "asc" } });
  const persona = computePersona(rows.map(rowToDerived));
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { personaJson: true } });
  const previous = personaFromJson(user?.personaJson);

  await prisma.user.update({ where: { id: userId }, data: { personaJson: persona ? JSON.stringify(persona) : null } });

  if (persona) {
    const changed =
      !previous ||
      previous.label !== persona.label ||
      previous.receiptCount !== persona.receiptCount ||
      JSON.stringify(previous.traits) !== JSON.stringify(persona.traits);
    if (changed) {
      await prisma.personaSnapshot.create({
        data: {
          userId,
          receiptCount: persona.receiptCount,
          label: persona.label,
          traitsJson: JSON.stringify(persona.traits),
          categoriesJson: JSON.stringify(persona.categories),
        },
      });
    }
  } else {
    await prisma.personaSnapshot.deleteMany({ where: { userId } });
  }
  return persona;
}

/**
 * Full pipeline for one uploaded file: parse (Mercura or mock), derive,
 * persist only derived data, delete the original, refresh the persona.
 */
export async function processReceipt(receiptId: string, tempPath: string, mimeType: string, fileName: string): Promise<void> {
  try {
    await prisma.receipt.update({ where: { id: receiptId }, data: { status: "PARSING" } });
    const buffer = await readFile(tempPath);
    const { receipt, source } = await parseReceipt({ buffer, mimeType, fileName });
    const derived = deriveReceipt(receipt);

    if (derived.kind === "discarded") {
      await prisma.receipt.update({
        where: { id: receiptId },
        data: {
          status: "DISCARDED",
          source,
          error: `Beleg aus Kategorie „${SENSITIVE_REASON_LABEL[derived.reason]}“ wird aus Datenschutzgründen verworfen und fließt nirgends ein.`,
        },
      });
      return;
    }

    const d = derived.data;
    const row = await prisma.receipt.update({
      where: { id: receiptId },
      data: {
        status: "DONE",
        source,
        error: null,
        purchasedAt: d.purchasedAt ? new Date(d.purchasedAt) : null,
        hourOfDay: d.hourOfDay,
        weekday: d.weekday,
        itemCount: d.itemCount,
        total: d.total,
        merchantCategory: d.merchantCategory,
        categoriesJson: JSON.stringify(d.categories),
        discountItems: d.discountItems,
      },
    });
    await refreshPersona(row.userId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unbekannter Fehler";
    await prisma.receipt
      .update({ where: { id: receiptId }, data: { status: "ERROR", error: `Beleg konnte nicht gelesen werden: ${message}` } })
      .catch(() => undefined);
  } finally {
    await deleteReceiptTemp(tempPath);
  }
}
