"use client";

import { useEffect, useRef, useState } from "react";
import { IconX } from "./icons";

/**
 * Camera scanner for receipts. Uses the rear camera via getUserMedia and hands a
 * JPEG File to the uploader. Falls back to the native camera picker on devices
 * that do not expose getUserMedia (or when access is denied).
 */
export function ReceiptScanner({ onCapture, disabled }: { onCapture: (file: File) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const fallback = useRef<HTMLInputElement>(null);

  const supported = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

  async function start() {
    setError(null);
    if (!supported) {
      fallback.current?.click();
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      stream.current = s;
      setOpen(true);
    } catch {
      // Permission denied or no camera: use the OS picker instead.
      fallback.current?.click();
    }
  }

  useEffect(() => {
    if (open && video.current && stream.current) {
      video.current.srcObject = stream.current;
      video.current.play().catch(() => undefined);
    }
  }, [open]);

  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setOpen(false);
  }

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  function capture() {
    const v = video.current;
    if (!v || v.videoWidth === 0) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Could not capture the frame.");
          return;
        }
        const stamp = new Date().toISOString().replace(/[:.]/g, "-");
        onCapture(new File([blob], `scan-${stamp}.jpg`, { type: "image/jpeg" }));
        stop();
      },
      "image/jpeg",
      0.92,
    );
  }

  return (
    <>
      <button type="button" className="btn w-full" onClick={start} disabled={disabled}>
        <IconCamera width={18} height={18} /> Scan with camera
      </button>
      <input
        ref={fallback}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onCapture(f);
          e.target.value = "";
        }}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {open && (
        <div className="fixed inset-0 z-50 bg-ink flex flex-col" role="dialog" aria-modal="true" aria-label="Receipt scanner">
          <div className="flex items-center justify-between p-4 text-paper">
            <span className="font-black uppercase tracking-wide text-sm">Scanner</span>
            <button type="button" className="btn btn-ghost text-paper min-h-0 h-10 w-10 p-0" onClick={stop} aria-label="Close scanner">
              <IconX width={20} height={20} />
            </button>
          </div>
          <div className="relative flex-1 overflow-hidden">
            <video ref={video} className="absolute inset-0 h-full w-full object-cover" playsInline muted />
            <div className="absolute inset-6 border-2 border-dashed border-paper/80 pointer-events-none" aria-hidden />
          </div>
          <div className="p-6 flex flex-col items-center gap-2">
            <button type="button" className="btn btn-signal w-full max-w-sm" onClick={capture}>
              Capture receipt
            </button>
            <p className="text-paper/70 text-xs text-center">Lay the receipt flat, fill the frame, hold still.</p>
          </div>
        </div>
      )}
    </>
  );
}

function IconCamera(p: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width={20} height={20} {...p}>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}
