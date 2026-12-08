/**
 * Client-side "thermal print" filter: turns a photo into a two-tone, dithered
 * portrait in receipt ink on paper, with a faint signal-red accent band.
 * Runs entirely in the browser; the original photo never leaves the device.
 */
export const AVATAR_W = 600;
export const AVATAR_H = 750;

const PAPER = [255, 253, 247];
const INK = [22, 21, 19];
const SIGNAL = [226, 48, 26];

export async function receiptAvatar(file: File | Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_W;
  canvas.height = AVATAR_H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas not supported");

  // cover-fit
  const scale = Math.max(AVATAR_W / bitmap.width, AVATAR_H / bitmap.height);
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;
  ctx.drawImage(bitmap, (AVATAR_W - w) / 2, (AVATAR_H - h) / 2, w, h);
  bitmap.close?.();

  const img = ctx.getImageData(0, 0, AVATAR_W, AVATAR_H);
  const d = img.data;
  const gray = new Float32Array(AVATAR_W * AVATAR_H);

  // luminance + contrast stretch
  let min = 255;
  let max = 0;
  for (let i = 0; i < gray.length; i++) {
    const g = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    gray[i] = g;
    if (g < min) min = g;
    if (g > max) max = g;
  }
  const range = Math.max(1, max - min);
  for (let i = 0; i < gray.length; i++) {
    const n = (gray[i] - min) / range;
    gray[i] = Math.pow(n, 0.9) * 255; // slight lift so faces stay readable
  }

  // Floyd–Steinberg dithering, with a coarse 2px cell for a thermal-print look
  const cell = 2;
  const cw = Math.floor(AVATAR_W / cell);
  const ch = Math.floor(AVATAR_H / cell);
  const small = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      let sum = 0;
      for (let dy = 0; dy < cell; dy++) for (let dx = 0; dx < cell; dx++) sum += gray[(y * cell + dy) * AVATAR_W + x * cell + dx];
      small[y * cw + x] = sum / (cell * cell);
    }
  }
  const out = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = y * cw + x;
      const old = small[i];
      const v = old < 128 ? 0 : 255;
      out[i] = v;
      const err = old - v;
      if (x + 1 < cw) small[i + 1] += (err * 7) / 16;
      if (y + 1 < ch) {
        if (x > 0) small[i + cw - 1] += (err * 3) / 16;
        small[i + cw] += (err * 5) / 16;
        if (x + 1 < cw) small[i + cw + 1] += (err * 1) / 16;
      }
    }
  }

  // paint: ink on paper, with a signal band behind the lower third
  const bandTop = Math.floor(AVATAR_H * 0.68);
  const bandBottom = Math.floor(AVATAR_H * 0.74);
  for (let y = 0; y < AVATAR_H; y++) {
    for (let x = 0; x < AVATAR_W; x++) {
      const sx = Math.min(cw - 1, Math.floor(x / cell));
      const sy = Math.min(ch - 1, Math.floor(y / cell));
      const dark = out[sy * cw + sx] === 0;
      const inBand = y >= bandTop && y < bandBottom;
      const c = dark ? INK : inBand ? SIGNAL : PAPER;
      const o = (y * AVATAR_W + x) * 4;
      d[o] = c[0];
      d[o + 1] = c[1];
      d[o + 2] = c[2];
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // receipt frame + caption
  ctx.strokeStyle = `rgb(${INK.join(",")})`;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, AVATAR_W - 6, AVATAR_H - 6);
  ctx.fillStyle = `rgb(${INK.join(",")})`;
  ctx.fillRect(0, AVATAR_H - 64, AVATAR_W, 64);
  ctx.fillStyle = `rgb(${PAPER.join(",")})`;
  ctx.font = "bold 26px ui-monospace, Menlo, monospace";
  ctx.textBaseline = "middle";
  ctx.fillText("* RECEIPTS * THERMAL PORTRAIT *", 24, AVATAR_H - 32);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not render avatar"))), "image/png");
  });
}
