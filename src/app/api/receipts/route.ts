import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { MAX_RECEIPT_BYTES, RECEIPT_TYPES, saveReceiptTemp } from "@/lib/files";
import { processReceipt } from "@/lib/receipts";
import { currentUserId } from "@/lib/session";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  const receipts = await prisma.receipt.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
  return NextResponse.json(
    receipts.map((r) => ({
      id: r.id,
      status: r.status,
      source: r.source,
      fileName: r.fileName,
      error: r.error,
      createdAt: r.createdAt.toISOString(),
      purchasedAt: r.purchasedAt?.toISOString() ?? null,
      itemCount: r.itemCount,
      total: r.total,
      merchantCategory: r.merchantCategory,
      categories: r.categoriesJson ? JSON.parse(r.categoriesJson) : {},
    })),
  );
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { consentAt: true } });
  if (!user?.consentAt) return NextResponse.json({ error: "Bitte zuerst der Verarbeitung zustimmen." }, { status: 403 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Keine Datei erhalten." }, { status: 400 });
  if (!RECEIPT_TYPES[file.type]) return NextResponse.json({ error: "Nur PDF, JPG oder PNG." }, { status: 415 });
  if (file.size > MAX_RECEIPT_BYTES) return NextResponse.json({ error: "Belege dürfen höchstens 10 MB groß sein." }, { status: 413 });
  if (file.size === 0) return NextResponse.json({ error: "Die Datei ist leer." }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const tempPath = await saveReceiptTemp(buffer, file.type);
  const receipt = await prisma.receipt.create({
    data: { userId, status: "UPLOADED", fileName: file.name.slice(0, 120), mimeType: file.type },
  });

  after(() => processReceipt(receipt.id, tempPath, file.type, file.name));
  return NextResponse.json({ id: receipt.id, status: receipt.status }, { status: 202 });
}
