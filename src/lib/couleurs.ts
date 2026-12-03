/** Teintes calculées à la construction : chaque couleur de projet devient une nuit profonde, un jour pâle ou une encre lisible. */
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function oklch(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = lin(((n >> 16) & 255) / 255), g = lin(((n >> 8) & 255) / 255), b = lin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}
const f = (l: number, c: number, h: number) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;
/** Une teinte presque grise reste grise : on ne fabrique pas de couleur. */
export const nuit = (x: string) => { const { c, h } = oklch(x); return f(0.225, Math.min(0.095, c * 0.75), h); };
export const jour = (x: string) => { const { c, h } = oklch(x); return f(0.972, Math.min(0.012, c * 0.08), h); };
export const lisible = (x: string) => { const { l, c, h } = oklch(x); return f(Math.min(l, 0.5), Math.min(0.19, c), h); };
export const lueur = (x: string) => { const { l, c, h } = oklch(x); return f(Math.max(0.34, Math.min(l, 0.6)), Math.min(0.2, c), h); };
