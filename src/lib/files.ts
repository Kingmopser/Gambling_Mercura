import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");
export const PHOTO_DIR = path.join(UPLOAD_ROOT, "photos");
export const RECEIPT_TMP_DIR = path.join(UPLOAD_ROOT, "receipts");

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

export async function savePhoto(buffer: Buffer, mimeType: string): Promise<string> {
  const ext = PHOTO_TYPES[mimeType];
  if (!ext) throw new Error("Unsupported photo type");
  await mkdir(PHOTO_DIR, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  await writeFile(path.join(PHOTO_DIR, name), buffer);
  return name;
}

export async function deletePhoto(name: string): Promise<void> {
  const safe = path.basename(name);
  try {
    await unlink(path.join(PHOTO_DIR, safe));
  } catch {
    /* already gone */
  }
}

/** Receipts are only stored while parsing and removed right after. */
export async function saveReceiptTemp(buffer: Buffer, mimeType: string): Promise<string> {
  const ext = RECEIPT_TYPES[mimeType] ?? "bin";
  await mkdir(RECEIPT_TMP_DIR, { recursive: true });
  const full = path.join(RECEIPT_TMP_DIR, `${randomUUID()}.${ext}`);
  await writeFile(full, buffer);
  return full;
}

export async function deleteReceiptTemp(fullPath: string): Promise<void> {
  try {
    await unlink(fullPath);
  } catch {
    /* already gone */
  }
}
