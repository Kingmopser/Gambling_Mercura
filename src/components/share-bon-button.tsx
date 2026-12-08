"use client";

import { useState } from "react";
import { CATEGORY_LABELS, type Category } from "@/lib/categories";
import { TRAIT_KEYS, TRAIT_META, type Persona } from "@/lib/persona";
import { IconShare } from "./icons";

/** Draws the persona receipt onto a canvas and shares/downloads it as PNG. */
export function ShareBonButton({ persona, name, guiltyPleasure }: { persona: Persona; name: string; guiltyPleasure?: string | null }) {
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    try {
      const blob = await renderBon(persona, name, guiltyPleasure ?? null);
      const file = new File([blob], `bon-persona-${name.toLowerCase()}.png`, { type: "image/png" });
      if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My receipt persona", text: `My receipt persona: ${persona.label}` });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" className="btn w-full" onClick={share} disabled={busy}>
      <IconShare /> {busy ? "Rendering image" : "Share as image"}
    </button>
  );
}

async function renderBon(persona: Persona, name: string, guiltyPleasure: string | null): Promise<Blob> {
  const W = 720;
  const pad = 56;
  const lines: Array<{ l: string; r?: string; bold?: boolean; big?: boolean; muted?: boolean; rule?: boolean; center?: boolean }> = [];
  lines.push({ l: "RECEIPT PERSONA", bold: true, big: true, center: true });
  lines.push({ l: name.toUpperCase(), muted: true, center: true });
  lines.push({ l: `${new Date().toLocaleDateString("en-GB")} · ${persona.receiptCount} RECEIPTS`, muted: true, center: true });
  lines.push({ l: "", rule: true });
  for (const k of TRAIT_KEYS) {
    const v = persona.traits[k];
    const meta = TRAIT_META[k];
    lines.push({ l: (v >= 50 ? meta.high : meta.low).toUpperCase(), r: `${Math.abs(v - 50) * 2} %` });
  }
  lines.push({ l: "", rule: true });
  for (const c of persona.topCategories) {
    lines.push({ l: CATEGORY_LABELS[c as Category].toUpperCase(), r: `${Math.round((persona.categories[c] ?? 0) * 100)} %` });
  }
  if (guiltyPleasure) lines.push({ l: "GUILTY PLEASURE", r: CATEGORY_LABELS[guiltyPleasure as Category] ?? guiltyPleasure });
  lines.push({ l: "", rule: true });
  lines.push({ l: "TOTAL", r: persona.label, bold: true, big: true });
  lines.push({ l: "", rule: true });
  lines.push({ l: "receipts · just for fun, not psychology", muted: true, center: true });

  const lineH = 40;
  const H = pad * 2 + lines.length * lineH + 120;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f3eee3";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(28, 28, W - 56, H - 56);
  // zigzag edges
  ctx.fillStyle = "#f3eee3";
  for (let x = 28; x < W - 28; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 28);
    ctx.lineTo(x + 12, 40);
    ctx.lineTo(x + 24, 28);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, H - 28);
    ctx.lineTo(x + 12, H - 40);
    ctx.lineTo(x + 24, H - 28);
    ctx.closePath();
    ctx.fill();
  }

  let y = pad + 40;
  for (const line of lines) {
    if (line.rule) {
      ctx.strokeStyle = "#d8d1c2";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(pad, y - 12);
      ctx.lineTo(W - pad, y - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      y += lineH * 0.6;
      continue;
    }
    ctx.fillStyle = line.muted ? "#847f74" : "#161513";
    const size = line.big ? 30 : line.muted ? 18 : 22;
    ctx.font = `${line.bold ? "800" : "500"} ${size}px ui-monospace, Menlo, monospace`;
    if (line.center) {
      ctx.textAlign = "center";
      ctx.fillText(line.l, W / 2, y);
    } else {
      ctx.textAlign = "left";
      ctx.fillText(line.l, pad, y);
      if (line.r) {
        ctx.textAlign = "right";
        if (line.big) ctx.fillStyle = "#e2301a";
        ctx.fillText(line.r, W - pad, y);
      }
    }
    y += lineH;
  }
  // barcode
  let h = 7;
  for (const ch of persona.label) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  let x = pad;
  ctx.fillStyle = "#161513";
  while (x < W - pad) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const w = 2 + (h % 5);
    ctx.fillRect(x, y + 10, w, 60);
    x += w + 3 + ((h >> 8) % 4);
  }
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
}
