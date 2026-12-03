/** Ressort amorti, stable quel que soit le débit d'images (intégration exacte approchée par sous-pas). */
export class Ressort {
  v = 0;
  constructor(public x = 0, public but = x, public raideur = 120, public frein = 18) {}
  pas(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (this.raideur * (this.but - this.x) - this.frein * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get repos() { return Math.abs(this.v) < 0.001 && Math.abs(this.but - this.x) < 0.001; }
}
export const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lisse = (a: number, b: number, x: number) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
