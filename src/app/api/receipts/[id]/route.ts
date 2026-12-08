import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { refreshPersona } from "@/lib/receipts";
import { currentUserId } from "@/lib/session";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  const { id } = await params;
  const receipt = await prisma.receipt.findFirst({ where: { id, userId } });
  if (!receipt) return NextResponse.json({ error: "Beleg nicht gefunden." }, { status: 404 });
  await prisma.receipt.delete({ where: { id } });
  await refreshPersona(userId);
  return NextResponse.json({ ok: true });
}
