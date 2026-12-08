"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORY_LABELS, type Category } from "@/lib/categories";
import { IconCheck, IconSpinner, IconTrash, IconUpload, IconX } from "./icons";
import { ReceiptScanner } from "./receipt-scanner";

interface ReceiptItem {
  id: string;
  status: "UPLOADED" | "PARSING" | "DONE" | "ERROR" | "DISCARDED";
  source: string | null;
  fileName: string;
  error: string | null;
  createdAt: string;
  purchasedAt: string | null;
  itemCount: number | null;
  total: number | null;
  merchantCategory: string | null;
  categories: Partial<Record<Category, { count: number; amount: number }>>;
}

const STATUS_LABEL: Record<ReceiptItem["status"], string> = {
  UPLOADED: "Uploaded",
  PARSING: "Reading",
  DONE: "Done",
  ERROR: "Error",
  DISCARDED: "Discarded",
};

const ACCEPT = ["application/pdf", "image/jpeg", "image/png"];
const MAX = 10 * 1024 * 1024;

export function ReceiptUploader({ initial }: { initial: ReceiptItem[] }) {
  const [items, setItems] = useState<ReceiptItem[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [uploading, setUploading] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pendingBefore = useRef(initial.some((i) => i.status === "UPLOADED" || i.status === "PARSING"));

  const refresh = useCallback(async () => {
    const res = await fetch("/api/receipts", { cache: "no-store" });
    if (!res.ok) return;
    const next: ReceiptItem[] = await res.json();
    setItems(next);
    const pendingNow = next.some((i) => i.status === "UPLOADED" || i.status === "PARSING");
    if (pendingBefore.current && !pendingNow) router.refresh();
    pendingBefore.current = pendingNow;
  }, [router]);

  const hasPending = items.some((i) => i.status === "UPLOADED" || i.status === "PARSING");
  useEffect(() => {
    if (!hasPending) return;
    const t = setInterval(refresh, 1500);
    return () => clearInterval(t);
  }, [hasPending, refresh]);

  async function upload(files: FileList | File[] | null) {
    if (!files) return;
    setError(null);
    for (const file of Array.from(files)) {
      if (!ACCEPT.includes(file.type)) {
        setError(`"${file.name}" is not a PDF, JPG or PNG.`);
        continue;
      }
      if (file.size > MAX) {
        setError(`"${file.name}" is larger than 10 MB.`);
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/receipts", { method: "POST", body: fd });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) setError(json.error ?? "Upload failed.");
      } catch {
        setError("Upload failed. Are you online?");
      } finally {
        setUploading((n) => n - 1);
      }
    }
    pendingBefore.current = true;
    await refresh();
    if (input.current) input.current.value = "";
  }

  async function remove(id: string) {
    const res = await fetch(`/api/receipts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((list) => list.filter((i) => i.id !== id));
      router.refresh();
    }
  }

  const done = items.filter((i) => i.status === "DONE").length;

  return (
    <div className="space-y-6">
      <div
        className="dropzone"
        data-over={over}
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          upload(e.dataTransfer.files);
        }}
      >
        <IconUpload className="mx-auto mb-2" width={30} height={30} />
        <p className="font-black text-lg">Drop a receipt here</p>
        <p className="text-sm text-ink-soft">or tap. PDF, JPG, PNG, up to 10 MB.</p>
        {uploading > 0 && (
          <p className="mt-2 text-sm font-bold flex items-center justify-center gap-2">
            <IconSpinner width={18} height={18} /> uploading {uploading} file(s)
          </p>
        )}
      </div>
      <input ref={input} type="file" accept=".pdf,image/jpeg,image/png,application/pdf" multiple hidden onChange={(e) => upload(e.target.files)} />
      <ReceiptScanner onCapture={(file) => upload([file])} disabled={uploading > 0} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="bon-row">
        <span className="label">Receipts</span>
        <span className="num text-sm text-ink-soft">{done} analysed</span>
      </div>

      {items.length === 0 ? (
        <p className="notice">No receipts yet. Your persona appears after three analysed receipts.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.id} className="bon !py-4">
              <div className="bon-row">
                <span className="font-sans font-bold truncate">{r.fileName}</span>
                <StatusBadge status={r.status} />
              </div>
              {r.status === "DONE" && (
                <div className="mt-2 text-sm text-ink-soft">
                  <div className="bon-row">
                    <span>{r.merchantCategory ? CATEGORY_LABELS[r.merchantCategory as Category] : "Unknown"}</span>
                    <span>{r.itemCount} items</span>
                  </div>
                  <div className="bon-row">
                    <span>{r.purchasedAt ? new Date(r.purchasedAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" }) : "Date unknown"}</span>
                    <span>{r.total?.toFixed(2)} EUR</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {Object.keys(r.categories).map((c) => (
                      <span key={c} className="chip !text-xs !py-0">
                        {CATEGORY_LABELS[c as Category]}
                      </span>
                    ))}
                  </div>
                  {r.source === "mock" && <p className="bon-muted mt-1">Demo data (mock adapter)</p>}
                </div>
              )}
              {(r.status === "ERROR" || r.status === "DISCARDED") && r.error && <p className="mt-2 text-sm text-signal font-sans">{r.error}</p>}
              <div className="mt-2 flex justify-end">
                <button type="button" className="btn btn-ghost min-h-0 h-9 px-2 text-sm" onClick={() => remove(r.id)}>
                  <IconTrash width={16} height={16} /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: ReceiptItem["status"] }) {
  const Icon = status === "DONE" ? IconCheck : status === "ERROR" || status === "DISCARDED" ? IconX : IconSpinner;
  const cls = status === "DONE" ? "chip text-ok border-ok" : status === "ERROR" || status === "DISCARDED" ? "chip chip-signal" : "chip";
  return (
    <span className={cls}>
      <Icon width={14} height={14} /> {STATUS_LABEL[status]}
    </span>
  );
}
