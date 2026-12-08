"use client";

import { useRef, useState } from "react";
import { receiptAvatar } from "@/lib/avatar-filter";
import { IconTrash, IconUpload } from "./icons";

export interface PhotoItem {
  id: string;
  url: string;
}

export function PhotoManager({ initial, onChange }: { initial: PhotoItem[]; onChange?: (photos: PhotoItem[]) => void }) {
  const [photos, setPhotos] = useState<PhotoItem[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const avatarInput = useRef<HTMLInputElement>(null);

  const update = (next: PhotoItem[]) => {
    setPhotos(next);
    onChange?.(next);
  };

  async function upload(files: FileList | File[] | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/photos", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Upload failed.");
        break;
      }
      update([...photos, json]);
      photos.push(json);
    }
    setBusy(false);
    if (input.current) input.current.value = "";
    if (avatarInput.current) avatarInput.current.value = "";
  }

  /** Turns a photo into a dithered receipt-print portrait in the browser, then uploads only the result. */
  async function makeAvatar(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await receiptAvatar(file);
      await upload([new File([blob], "receipt-avatar.png", { type: "image/png" })]);
    } catch {
      setError("Could not render the avatar from this image.");
      setBusy(false);
    }
  }

  async function remove(id: string) {
    const res = await fetch(`/api/photos/${id}`, { method: "DELETE" });
    if (res.ok) update(photos.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {photos.map((p, i) => (
          <figure key={p.id} className="photo-frame relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`Photo ${i + 1}`} />
            <button
              type="button"
              onClick={() => remove(p.id)}
              className="btn btn-signal absolute top-2 right-2 min-h-0 h-9 w-9 p-0"
              aria-label="Delete photo"
            >
              <IconTrash width={18} height={18} />
            </button>
          </figure>
        ))}
        {photos.length < 4 && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="photo-frame flex flex-col items-center justify-center gap-2 font-bold text-sm border-dashed"
            disabled={busy}
          >
            <IconUpload />
            {busy ? "Uploading" : "Add photo"}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
      <input ref={avatarInput} type="file" accept="image/*" hidden onChange={(e) => makeAvatar(e.target.files)} />
      {photos.length < 4 && (
        <button type="button" className="btn w-full" onClick={() => avatarInput.current?.click()} disabled={busy}>
          {busy ? "Printing" : "Print a receipt-style avatar from a photo"}
        </button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="text-sm text-muted">JPG, PNG or WebP, up to 5 MB, at most four photos. The avatar filter runs on your device; only the printed result is uploaded.</p>
    </div>
  );
}
