// Les yeux « Singularité » d'Orion, les mêmes que sur le robot (orion-cerveau/yeux/yeux/singularite.h), portés pour le navigateur.
// Les tables (trou.gz) viennent du même calcul : chaque pixel connaît le trajet de sa lumière autour du trou noir.
const N = 240, C = 360, GR = 96, GA = 1024, R0 = 2.6, R1 = 11.5, CIEL = 65536, QUART = 14400, GAZ = GR * GA, BORD = 196, GRIS = 1 << 20 | 1 << 10 | 1;
const borne = (v, a, b) => v < a ? a : v > b ? b : v, cloche = (v, l) => Math.exp(-(v / l) * (v / l)), frac = (v) => v - Math.floor(v);
const lum = (r, g, b) => borne(r, 0, 255) << 20 | borne(g, 0, 255) << 10 | borne(b, 0, 255);
const plafonne = (c) => (c | (((c >>> 8) | (c >>> 9)) & GRIS) * 255) & (255 * GRIS);
const bruit = (i) => { let h = (Math.imul(i, 374761393) + 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) & 0xFFFF) / 65535; };

export const EXPRESSIONS = {
  //          haut  bas   pente  pup.  gx     gy     r    g    b    vie  cligne
  neutre:    [0.86, 0.06, 0.05, 0.45, 0, 0, 40, 190, 255, 1, 4.5],
  ecoute:    [1.05, 0, -0.04, 0.80, 0, -0.05, 40, 225, 235, 0.25, 5.5],
  reflechit: [0.72, 0.12, 0.02, 0.35, 0.55, -0.75, 130, 120, 255, 0.35, 3.2],
  parle:     [0.84, 0.12, 0.08, 0.50, 0, 0, 60, 170, 255, 0.55, 3.6],
  rale:      [0.56, 0.20, 0.34, 0.28, 0.10, 0.05, 255, 140, 60, 0.35, 3],
  content:   [0.88, 0.82, -0.03, 0.75, 0, 0, 60, 220, 190, 0.5, 3.5],
  surpris:   [1.16, 0, -0.10, 0.08, 0, 0, 90, 205, 255, 0.15, 7],
  triste:    [0.66, 0.10, -0.34, 0.70, 0, 0.35, 70, 130, 225, 0.4, 4],
  mefiant:   [0.46, 0.58, 0.12, 0.30, 0, 0, 150, 215, 90, 0.8, 4.2],
  dort:      [0, 0, 0, 0.45, 0, 0.3, 40, 120, 200, 0, 0],
};

const ressort = () => ({ v: 0, dv: 0 });
function vers(s, cible, dt, w, frein = 0.86) {
  const n = 1 + Math.floor(dt / 0.004);
  for (let i = 0; i < n; i++) { s.dv += (w * w * (cible - s.v) - 2 * frein * w * s.dv) * (dt / n); s.v += s.dv * (dt / n); }
}

export class Regard {                          // clignements, petits mouvements, humeurs
  constructor() {
    this.expression = "dort"; this.niveau = 0; this.t = 0;
    this.r = Object.fromEntries("x y h b p pup cr cg cb".split(" ").map((k) => [k, ressort()]));
    this.saut = 0; this.cligne = 3; this.cligner = this.roulade = this.clinDebut = this.fin = -9; this.sx = this.sy = this.rx = this.ry = 0;
  }
  choisit(e) { if (e === this.expression || !EXPRESSIONS[e]) return; if (this.expression === "dort" || Math.random() > 0.33) this.cligner = this.t; this.expression = e; }
  regarde(x, y, duree = 2.5) { this.rx = borne(x, -1, 1); this.ry = borne(y, -1, 1); this.fin = this.t + duree; }
  roule() { this.roulade = this.t; this.cligne = this.t + 1.6; }
  clin() { this.clinDebut = this.t; }
  avance(dt) {
    dt = borne(dt, 0.001, 0.05); this.t += dt;
    const t = this.t, e = EXPRESSIONS[this.expression], r = this.r, h = (a, b) => a + (b - a) * Math.random();
    if (t > this.saut) { this.sx = h(-0.34, 0.34) * e[9]; this.sy = h(-0.2, 0.2) * e[9]; if (Math.random() < 0.33) this.sx = this.sy = 0; this.saut = t + h(0.7, 3.2); }
    let gx = e[4] + this.sx, gy = e[5] + this.sy, w = 26, haut = e[0], pente = e[2];
    if (t < this.fin) { gx = this.rx; gy = this.ry; w = 15; }
    const q = (t - this.roulade) / 1.25;
    if (q >= 0 && q < 1) { const a = Math.PI * (1 + q); gx = 0.85 * Math.cos(a); gy = -0.15 + 0.9 * Math.sin(a); w = 40; haut = Math.max(haut, 0.8); pente *= 0.4; }
    if (this.expression === "parle") haut += 0.1 * this.niveau;
    vers(r.x, gx, dt, w, 1); vers(r.y, gy, dt, w, 1); vers(r.h, haut, dt, this.expression === "surpris" ? 30 : 16); vers(r.b, e[1], dt, 14); vers(r.p, pente, dt, 14);
    vers(r.pup, e[3] + 0.03 * Math.sin(t * 1.7) + 0.28 * this.niveau, dt, 9); vers(r.cr, e[6], dt, 6); vers(r.cg, e[7], dt, 6); vers(r.cb, e[8], dt, 6);
    const voix = borne(this.niveau * 1.6, 0, 1); this.niveau *= Math.exp(-dt * 9);
    if (e[10] > 0 && t > this.cligne) { this.cligner = t; this.cligne = t + (Math.random() < 0.14 ? 0.32 : e[10] * h(0.5, 1.6)); }
    const ferme = (x, d, tient, o) => { if (x < 0 || x > d + tient + o) return 0; const v = x < d ? x / d : x < d + tient ? 1 : 1 - (x - d - tient) / o; return v * v * (3 - 2 * v); };
    const f = ferme(t - this.cligner, 0.07, 0.03, 0.13), c = ferme(t - this.clinDebut, 0.09, 0.28, 0.16);
    let ouvert = Math.max(r.h.v, 0) * (1 - f); if (this.expression === "dort") ouvert += 0.012 * (1 + Math.sin(t * 1.3));
    const o = { gx: r.x.v, gy: r.y.v, bas: r.b.v, pente: r.p.v, pupille: r.pup.v, r: borne(r.cr.v, 0, 255), g: borne(r.cg.v, 0, 255), b: borne(r.cb.v, 0, 255), voix, haut: ouvert };
    this.gauche = { ...o, gx: o.gx + 0.05, haut: o.haut * (1 - c), bas: o.bas + 0.35 * c };
    this.droite = { ...o, gx: o.gx - 0.05, haut: o.haut + (this.expression === "mefiant" ? 0.16 : 0) };
  }
}

let tables;
export function charger(adresse = "/orion/trou.gz") {
  return tables ??= fetch(adresse).then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(async (b) => {
    const u = new Uint8Array(b);               // certains serveurs décompressent eux-mêmes
    if (u[0] === 0x1f && u[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const o = 24, r = C * C * 8;
    return { rayons: new Uint32Array(b, o, C * C * 2), gaz: new Uint8Array(b, o + r, GAZ), verre: new Uint8Array(b, o + r + GAZ, QUART), ciel: new Uint8Array(b, o + r + GAZ + QUART, CIEL), quart: new Uint8Array(b, o + r + GAZ + QUART + CIEL, QUART) };
  });
}

export class Singularite {
  constructor(t) {
    this.t = t; this.feu = new Uint32Array(2048); this.nuee = new Uint32Array(256); this.jet = new Uint32Array(64); this.cerne = new Uint32Array(256);
    this.tourA = new Uint16Array(256); this.tourB = new Uint16Array(256); this.ride = new Int16Array(256); this.eclat = new Uint8Array(256); this.traine = new Uint8Array(256); this.vitre = new Uint8Array(256);
    this.orbe = new Float64Array(256); this.couleur = [-99, 0, 0]; this.ligne = new Uint32Array(330);
    this.pv = [1.25, 1.1, 2.5].map((p) => Float64Array.from({ length: 64 }, (_, i) => (i / 63) ** p));
    for (let i = 0; i < 256; i++) {
      const d = i / 256;
      this.vitre[i] = 16 * borne((114 - i / 2) / 10, 0, 1) + 0.5; this.orbe[i] = 1.75 * (R0 + (R1 - R0) * i / 255) ** -1.5;
      this.traine[i] = 255 * borne(Math.exp(-(1 - d) / 0.13) + cloche(d, 0.012) + cloche(1 - d, 0.012), 0, 1);
    }
    this.oeils = [0, 1].map((k) => ({ miroir: !!k, haut: new Int32Array(N), bas: new Int32Array(N), cx: 120, cy: 120 }));
  }
  colore(tp) {
    this.couleur = tp;
    const mx = Math.max(...tp) / 255, ch = borne((tp[0] - tp[2]) / 150, 0, 1), pv = this.pv;
    const loin = [borne((0.55 * tp[2] + 0.45 * tp[0]) * (1 - ch) + 0.86 * tp[0] * ch, 0, 255), tp[1] * (0.22 + 0.08 * ch), borne((0.62 * tp[2] + 0.30 * tp[0]) * (1 - ch) + 0.30 * tp[2] * ch, 0, 255)];
    const pres = tp.map((x) => { const w = x / 255; return (x * (1 - ch) + 255 * w * Math.sqrt(w) * ch) / mx; });
    for (let i = 0; i < 32; i++) {
      const q = i / 31, m = borne(q * 1.55 - 0.25, 0, 1), fo = 1.05 - 0.75 * q, n = pres.map((x, j) => (x * (1 - m) + loin[j] / mx * m) * 1.15);
      for (let k = 0; k < 64; k++) {
        const b = borne(pv[2][k] * fo, 0, 1) * 0.95, r = n[0] * pv[0][k], v = n[1] * pv[1][k], l = n[2] * pv[1][k];
        this.feu[i * 64 + k] = lum(r + (255 - r) * b, v + (255 - v) * b, l + (255 - l) * b * (1 - 0.316 * ch));
      }
    }
    for (let i = 0; i < 256; i++) {
      const v = borne(i / 118, 0, 1), e = borne((i - 118) / 137, 0, 1), r = i / 2, z = 1 - e, h = i <= BORD ? 0 : 0.55 * cloche(r - 113.5, 2.2) + 0.17 * cloche(r - 107, 5), w = i / 63;
      this.nuee[i] = lum(3 + z * v * (0.10 * loin[0] + 0.62 * loin[0] * v) + 225 * e, 4 + z * v * 0.16 * tp[1] * (1 - 0.5 * v) + 236 * e, 12 + z * v * (26 + 0.46 * tp[2]) + 243 * e);
      this.cerne[i] = lum(h * (30 + 0.6 * loin[0]), h * (20 + 0.6 * tp[1]), h * (50 + 0.8 * tp[2]));
      if (i < 64) this.jet[i] = lum(w * tp[0] * 0.9 + 215 * w * w, w * tp[1] + 190 * w * w, w * 255);
    }
  }
  prepare(g, d, t) {
    const tp = [g.r, g.g, g.b], c = this.couleur;
    if (Math.abs(tp[0] - c[0]) + Math.abs(tp[1] - c[1]) + Math.abs(tp[2] - c[2]) > 0.7) this.colore(tp);
    const T = 9, a = frac(t / T), b2 = frac(t / T + 0.5), E = 7, n = Math.floor(t / E), ph = t - n * E, r0 = 3.4 + 2.6 * bruit(n * 7 + 3), fo = borne(ph / 0.5, 0, 1) * borne((E - ph) / 2.2, 0, 1);
    this.mixe = Math.trunc(256 * (1 - Math.abs(2 * a - 1))); this.te = Math.trunc(-(ph * 1.75 / (r0 * Math.sqrt(r0)) + bruit(n * 7)) * 65536) & 65535;
    const ka = -(a - 0.5) * T * 65536, kb = -(b2 - 0.5) * T * 65536;
    for (let i = 0; i < 256; i++) { const e = R0 + (R1 - R0) * i / 255 - r0; this.tourA[i] = ka * this.orbe[i]; this.tourB[i] = kb * this.orbe[i] + 24248; this.eclat[i] = Math.abs(e) < 1.3 ? 255 * fo * cloche(e, 0.55) : 0; }
    const lo = (t % 13 - 1.5) * 62; this.ondule = lo > 20 && lo < 190;
    if (this.ondule) for (let i = 0; i < 256; i++) { const z = (i / 2 - lo) / 13; this.ride[i] = z * z > 9 ? 0 : 2600 * z * Math.exp(-z * z) * borne((190 - lo) / 70, 0, 1); }
    this.glisse = Math.trunc(t * 3.2 % 256 * 256) & 65535; this.zoom = Math.trunc(65536 / (0.90 + 0.22 * borne(g.pupille, 0, 1)));
    this.souffle = Math.trunc(256 * borne(g.voix * 1.5, 0, 1)); this.pj = Math.trunc(t * 70 % 256);
    [g, d].forEach((p, k) => {
      const o = this.oeils[k], vx = 120 + borne(p.gx, -1, 1) * 40, vy = 120 + borne(p.gy, -1, 1) * 36;
      if (Math.abs(vx - o.cx) > 0.8) o.cx = Math.round(vx); if (Math.abs(vy - o.cy) > 0.8) o.cy = Math.round(vy);
      const h = borne(p.haut + 0.16 * borne(p.haut * 2 - 0.6, 0, 1), 0, 1.2), f = borne(1 - h * 3, 0, 1), bs = borne(p.bas, 0, 1), yh = 152 - 158 * h; let yb = 272 - 114 * bs; yb += (153 - yb) * f;
      o.trait = Math.trunc(7 + 25 * f);
      for (let x = 0; x < N; x++) {
        const u = (x - 119.5) / 120, a1 = yh + 30 * u * u * (1 - f) - 20 * u * u * f + p.pente * 62 * u * (k ? -1 : 1) * (1 - f), b1 = yb + (34 * bs - 10) * u * u * (1 - f) - 20 * u * u * f;
        o.haut[x] = a1 * 256; o.bas[x] = Math.max(a1, b1) * 256;
      }
    });
  }
  disque(m) {
    const t = this.t, e = (m >>> 8) & 255, r = m & 255, an = m >>> 16, l = (r * GR >> 8) * GA;
    const n = (t.gaz[l + (((an + this.tourA[r]) & 65535) >> 6)] * this.mixe + t.gaz[l + (((an + this.tourB[r]) & 65535) >> 6)] * (256 - this.mixe)) >> 8;
    let v = (26 + n) * e >> 7;
    if (this.eclat[r]) v += this.eclat[r] * this.traine[((an + this.te) & 65535) >> 8] * (e + 40) >>> 14;
    v >>= 2; return this.feu[(r >> 3) * 64 + (v > 63 ? 63 : v)];
  }
  lumiere(dy, s) {                             // une ligne, valable pour les deux yeux : s[dx + 164]
    const t = this.t, my = borne((dy * this.zoom >> 16) + 180, 0, C - 1) * C, ay = Math.abs(dy), dc = this.ondule && ay < 120 ? ay * 120 : -1;
    for (let dx = -164; dx <= 164; dx++) {
      const i = (my + borne(180 * 65536 + dx * this.zoom >> 16, 0, C - 1)) * 2, d = t.rayons[i], f = t.rayons[i + 1]; let c = 0;
      if ((f & 255) === 255) {
        const ex = Math.abs(dx), o = dc >= 0 && ex < 120 ? this.ride[t.quart[dc + ex]] : 0, u = ((f >>> 16) + this.glisse + o) & 65535, l = f & 0xFF00, k = u & 255;
        c = this.nuee[(t.ciel[l | u >> 8] * (256 - k) + t.ciel[l | ((u >> 8) + 1 & 255)] * k) >> 8];
        if (o > 300) c += this.nuee[Math.min((o - 300) >> 4, 72)];
      } else if (f & 0xFF00) c = this.disque(f);
      if (d & 0xFF00) c += this.disque(d);
      s[dx + 164] = c;
    }
    const on = (ay * 3 - this.pj) & 255, fj = this.souffle * (ay < 16 ? ay * 16 : 256 - ay) * (150 + (on < 128 ? on : 255 - on)) >> 16;
    if (fj > 0) { const xj = dy * 54 >> 8, lj = 5 + (ay >> 3); for (let dx = xj - lj + 1; dx < xj + lj; dx++) if (Math.abs(dx) <= 164) s[dx + 164] += this.jet[Math.trunc(fj * (lj - Math.abs(dx - xj)) / lj) >> 2 & 63]; }
  }
  // sorties : deux Uint32Array de 240 x 240 (pixels d'ImageData)
  dessine(a, b) {
    const t = this.t, l = this.ligne, bord = this.feu[9 * 64 + 44], cy = this.oeils[0].cy;
    for (let y = 0; y < N; y++) {
      this.lumiere(y - cy, l);
      const q = (y >= 120 ? y - 120 : 119 - y) * 120, v0 = (y >> 1) * 120, yy = y * 256 + 128;
      for (let k = 0; k < 2; k++) {
        const o = this.oeils[k], s = k ? b : a, base = y * N;
        for (let x = 0; x < N; x++) {
          const ds = t.quart[q + (x >= 120 ? x - 120 : 119 - x)]; if (ds > 239) { s[base + x] = 0; continue; }
          const m = Math.min(yy - o.haut[x], o.bas[x] - yy); let r = 0, g = 0, bl = 0;
          if (m > 0) {
            const c = plafonne(l[(o.miroir ? o.cx - x : x - o.cx) + 164]), z = this.cerne[ds]; let n = this.vitre[ds] / 16, h = t.verre[v0 + (x >> 1)];
            if (m < 5120) { n *= Math.min(m, 256) * (110 + (m * 7 >> 8)) / 65536; if (m < 256) h = h * m / 256; }
            r = (c >>> 20) * n + (z >>> 20) + h; g = (c >>> 10 & 255) * n + (z >>> 10 & 255) + h; bl = (c & 255) * n + (z & 255) + h;
          }
          const li = Math.abs(m);
          if (li < 520) { const w = (520 - li) * (70 + o.trait * 5) / 133120; r += (bord >>> 20) * w; g += (bord >>> 10 & 255) * w; bl += (bord & 255) * w; }
          // bord de l'écran rond adouci
          const al = ds > 236 ? 255 * (240 - ds) / 4 : 255;
          s[base + x] = al << 24 | Math.min(bl, 255) << 16 | Math.min(g, 255) << 8 | Math.min(r, 255);
        }
      }
    }
  }
}

// Anime deux <canvas>. Rend { regard, arreter } ; ne tourne que s'ils sont à l'écran.
export async function animer(gauche, droite, { debut = "neutre", images = 30 } = {}) {
  const s = new Singularite(await charger()), regard = new Regard(), t0 = Math.random() * 60;
  const c = [gauche, droite].map((e) => { e.width = e.height = N; const x = e.getContext("2d"), i = x.createImageData(N, N); return { x, i, p: new Uint32Array(i.data.buffer) }; });
  let vu = true, avant = 0, tourne = true; const io = new IntersectionObserver((l) => { vu = l.at(-1).isIntersecting; }); io.observe(gauche);
  const trame = () => { s.prepare(regard.gauche, regard.droite, t0 + regard.t); s.dessine(c[0].p, c[1].p); c.forEach((e) => e.x.putImageData(e.i, 0, 0)); };
  regard.choisit(debut);
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const boucle = (t) => {
    if (!tourne) return; requestAnimationFrame(boucle);
    if (!vu || document.hidden || t - avant < 1000 / images - 4) return;
    const dt = (t - avant) / 1000; avant = t;
    if (calme && regard.t > 1.5 && regard.fige === regard.expression) return;      // mouvement réduit : une image par humeur
    if (calme) { for (let i = 0; i < 60; i++) regard.avance(0.04); regard.cligner = -9; regard.avance(0.3); regard.fige = regard.expression; } else regard.avance(dt);
    trame();
  };
  regard.avance(0.02); requestAnimationFrame(boucle);
  return { regard, arreter() { tourne = false; io.disconnect(); } };
}
