import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { PHOTO_DIR } from "@/lib/files";
import { currentUserId } from "@/lib/session";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml" };

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  // Photos are profile content; only signed-in members may load them.
  if (!(await currentUserId())) return new NextResponse("Nicht angemeldet.", { status: 401 });
  const { name } = await params;
  const safe = path.basename(name);
  const ext = safe.split(".").pop()?.toLowerCase() ?? "";
  const type = TYPES[ext];
  if (!type) return new NextResponse("Nicht gefunden.", { status: 404 });
  try {
    const data = await readFile(path.join(PHOTO_DIR, safe));
    return new NextResponse(new Uint8Array(data), {
      headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return new NextResponse("Nicht gefunden.", { status: 404 });
  }
}
