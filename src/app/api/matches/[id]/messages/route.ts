import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUserId } from "@/lib/session";

async function ownMatch(userId: string, id: string) {
  return prisma.match.findFirst({ where: { id, OR: [{ userAId: userId }, { userBId: userId }] } });
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  const { id } = await params;
  if (!(await ownMatch(userId, id))) return NextResponse.json({ error: "Match nicht gefunden." }, { status: 404 });
  const after = new URL(req.url).searchParams.get("after");
  const messages = await prisma.message.findMany({
    where: { matchId: id, ...(after ? { createdAt: { gt: new Date(after) } } : {}) },
    orderBy: { createdAt: "asc" },
    take: 200,
  });
  return NextResponse.json(
    messages.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString(), mine: m.senderId === userId })),
  );
}

const schema = z.object({ body: z.string().trim().min(1, "Leere Nachricht.").max(1000, "Höchstens 1000 Zeichen.") });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  const { id } = await params;
  if (!(await ownMatch(userId, id))) return NextResponse.json({ error: "Match nicht gefunden." }, { status: 404 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ungültig." }, { status: 400 });
  const m = await prisma.message.create({ data: { matchId: id, senderId: userId, body: parsed.data.body } });
  return NextResponse.json({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString(), mine: true }, { status: 201 });
}
