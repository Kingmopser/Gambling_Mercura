import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { MAX_PHOTO_BYTES, PHOTO_TYPES, savePhoto } from "@/lib/files";
import { currentUserId } from "@/lib/session";

const MAX_PHOTOS = 4;

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Keine Datei erhalten." }, { status: 400 });
  if (!PHOTO_TYPES[file.type]) return NextResponse.json({ error: "Nur JPG, PNG oder WebP." }, { status: 415 });
  if (file.size > MAX_PHOTO_BYTES) return NextResponse.json({ error: "Fotos dürfen höchstens 5 MB groß sein." }, { status: 413 });

  const count = await prisma.photo.count({ where: { userId } });
  if (count >= MAX_PHOTOS) return NextResponse.json({ error: `Höchstens ${MAX_PHOTOS} Fotos.` }, { status: 400 });

  const name = await savePhoto(Buffer.from(await file.arrayBuffer()), file.type);
  const photo = await prisma.photo.create({ data: { userId, path: name, position: count } });
  return NextResponse.json({ id: photo.id, url: `/api/files/photos/${photo.path}` });
}

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  const photos = await prisma.photo.findMany({ where: { userId }, orderBy: { position: "asc" } });
  return NextResponse.json(photos.map((p) => ({ id: p.id, url: `/api/files/photos/${p.path}` })));
}
