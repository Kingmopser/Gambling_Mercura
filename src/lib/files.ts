import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { del, put } from "@vercel/blob";

export const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");
export const PHOTO_DIR = path.join(UPLOAD_ROOT, "photos");

export const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};
export const RECEIPT_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};
export const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** On Vercel the filesystem is read-only, so photos go to Vercel Blob when a token is configured. */
function blobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/**
 * Stores a profile photo and returns the value persisted in Photo.path:
 * a local file name, or the Blob URL when running with Vercel Blob.
 */
export async function savePhoto(buffer: Buffer, mimeType: string): Promise<string> {
  const ext = PHOTO_TYPES[mimeType];
  if (!ext) throw new Error("Unsupported photo type");
  const name = `${randomUUID()}.${ext}`;
  if (blobEnabled()) {
    const blob = await put(`photos/${name}`, buffer, { access: "public", contentType: mimeType, addRandomSuffix: false });
    return blob.url;
  }
  await mkdir(PHOTO_DIR, { recursive: true });
  await writeFile(path.join(PHOTO_DIR, name), buffer);
  return name;
}

export async function deletePhoto(stored: string): Promise<void> {
  if (stored.startsWith("/")) return; // bundled demo portrait, nothing to delete
  if (stored.startsWith("http")) {
    if (blobEnabled()) await del(stored).catch(() => undefined);
    return;
  }
  try {
    await unlink(path.join(PHOTO_DIR, path.basename(stored)));
  } catch {
    /* already gone */
  }
}
