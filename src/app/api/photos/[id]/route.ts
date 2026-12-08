import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { deletePhoto } from "@/lib/files";
import { currentUserId } from "@/lib/session";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const { id } = await params;
  const photo = await prisma.photo.findFirst({ where: { id, userId } });
  if (!photo) return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  await prisma.photo.delete({ where: { id } });
  await deletePhoto(photo.path);
  return NextResponse.json({ ok: true });
}
