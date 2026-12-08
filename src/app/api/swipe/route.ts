import { NextResponse } from "next/server";
import { z } from "zod";
import { buildMatchBon } from "@/lib/bon";
import { prisma } from "@/lib/db";
import { personaFromJson } from "@/lib/persona";
import { currentUserId } from "@/lib/session";

const schema = z.object({ toId: z.string().min(1), liked: z.boolean() });

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  const { toId, liked } = parsed.data;
  if (toId === userId) return NextResponse.json({ error: "Nett, aber nein." }, { status: 400 });

  const [me, other] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.user.findUnique({ where: { id: toId } }),
  ]);
  if (!me || !other) return NextResponse.json({ error: "Profil nicht gefunden." }, { status: 404 });

  await prisma.swipe.upsert({
    where: { fromId_toId: { fromId: userId, toId } },
    create: { fromId: userId, toId, liked },
    update: { liked },
  });

  if (!liked) return NextResponse.json({ matched: false });

  const reverse = await prisma.swipe.findUnique({ where: { fromId_toId: { fromId: toId, toId: userId } } });
  if (!reverse?.liked) return NextResponse.json({ matched: false });

  const [a, b] = [userId, toId].sort();
  const existing = await prisma.match.findUnique({ where: { userAId_userBId: { userAId: a, userBId: b } } });
  if (existing) return NextResponse.json({ matched: true, matchId: existing.id });

  const pa = personaFromJson(a === userId ? me.personaJson : other.personaJson);
  const pb = personaFromJson(b === userId ? me.personaJson : other.personaJson);
  if (!pa || !pb) return NextResponse.json({ matched: false });
  const nameA = (a === userId ? me.name : other.name) ?? "Du";
  const nameB = (b === userId ? me.name : other.name) ?? "Du";
  const bon = buildMatchBon({ name: nameA, persona: pa }, { name: nameB, persona: pb }, `${a}:${b}`);
  const match = await prisma.match.create({ data: { userAId: a, userBId: b, bonJson: JSON.stringify(bon) } });
  return NextResponse.json({ matched: true, matchId: match.id, percentage: bon.percentage });
}
