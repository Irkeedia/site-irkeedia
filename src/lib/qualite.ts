/** Ce que la machine peut faire : le site s'adapte, il ne rame jamais. */
export const reduit = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const tactile = () => matchMedia("(hover: none), (pointer: coarse)").matches;

let cache: 0 | 1 | 2 | undefined;
/** 0 : pas de WebGL · 1 : sobre · 2 : tout */
export function niveau(): 0 | 1 | 2 {
  if (cache !== undefined) return cache;
  if (reduit() || location.search.includes("sobre")) return (cache = 0);
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return (cache = 0);
  const c = document.createElement("canvas");
  const gl = c.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return (cache = 0);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  const peu = (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4;
  return (cache = peu ? 1 : 2);
}

/** Résolution qui descend toute seule si les images traînent, et remonte prudemment. */
export class Cadence {
  dpr: number;
  private max: number;
  private somme = 0;
  private n = 0;
  constructor(private change: (dpr: number) => void, plafond = 2) {
    this.max = Math.min(window.devicePixelRatio || 1, niveau() === 1 ? 1 : plafond);
    this.dpr = this.max;
  }
  image(dt: number) {
    if (dt > 0.2) return;
    this.somme += dt;
    if (++this.n < 40) return;
    const m = this.somme / this.n;
    this.somme = this.n = 0;
    const min = 0.6;
    if (m > 1 / 42 && this.dpr > min) this.change((this.dpr = Math.max(min, this.dpr * 0.8)));
    else if (m < 1 / 57 && this.dpr < this.max) this.change((this.dpr = Math.min(this.max, this.dpr * 1.06)));
  }
}

/** Boucle d'animation qui ne tourne que si l'élément est visible et l'onglet actif. */
export function boucle(el: Element, pas: (t: number, dt: number) => void, marge = "10%") {
  let raf = 0, avant = 0, visible = false;
  const tic = (ms: number) => {
    const t = ms / 1000;
    const dt = avant ? Math.min(t - avant, 0.05) : 1 / 60;
    avant = t;
    pas(t, dt);
    raf = requestAnimationFrame(tic);
  };
  const maj = () => {
    const actif = visible && !document.hidden;
    if (actif && !raf) { avant = 0; raf = requestAnimationFrame(tic); }
    if (!actif && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; maj(); }, { rootMargin: marge });
  io.observe(el);
  document.addEventListener("visibilitychange", maj);
  return () => { io.disconnect(); document.removeEventListener("visibilitychange", maj); cancelAnimationFrame(raf); };
}

/** Attend que l'élément approche de l'écran, puis un moment de calme, avant de lancer un travail lourd. */
export function approche(el: Element, faire: () => void, marge = "120%") {
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const calme = (window as any).requestIdleCallback as undefined | ((f: () => void, o: object) => void);
    calme ? calme(faire, { timeout: 700 }) : setTimeout(faire, 60);
  }, { rootMargin: `${marge} 0px` });
  io.observe(el);
}
