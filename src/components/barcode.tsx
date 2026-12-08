/** Flat SVG barcode derived deterministically from a string. Decorative only. */
export function Barcode({ value, height = 44, className = "" }: { value: string; height?: number; className?: string }) {
  let h = 2166136261;
  for (const ch of value) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const bars: Array<{ x: number; w: number }> = [];
  let x = 0;
  let seed = h;
  for (let i = 0; i < 46; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    const w = 1 + (seed % 3);
    const gap = 1 + ((seed >> 8) % 2);
    bars.push({ x, w });
    x += w + gap;
  }
  return (
    <svg
      className={className}
      viewBox={`0 0 ${x} ${height}`}
      width="100%"
      height={height}
      preserveAspectRatio="none"
      aria-hidden
      role="img"
    >
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={height} fill="#161513" />
      ))}
    </svg>
  );
}
