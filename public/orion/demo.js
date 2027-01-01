// Orion simulé : une pièce, un lidar, deux caméras et des roues. La télécommande est la vraie application du robot ;
// ici, ses demandes (/api/...) sont interceptées et aucune ne quitte cette page.
import { animer, EXPRESSIONS } from "/orion/yeux.js";

/* ---------- la pièce (cm) ---------- */
const L = 620, P = 460, CORPS = { avant: 10, arriere: 28, demi_largeur: 16 }, STOP_AV = 25, STOP_AR = 20;
const boites = [                                // x, y, largeur, profondeur, bas, haut, couleur
  [30, 350, 210, 85, 0, 72, [58, 74, 140]], [30, 410, 210, 26, 0, 112, [48, 62, 122]],                    // canapé
  [0, 90, 34, 150, 0, 190, [92, 66, 52]], [500, 395, 120, 45, 0, 78, [110, 82, 60]], [520, 400, 80, 6, 84, 150, [20, 26, 40]],   // bibliothèque, meuble, écran
  [255, 185, 120, 70, 42, 47, [150, 112, 78]], [428, 60, 42, 42, 0, 40, [168, 128, 84]],                   // table basse, carton
];
const ronds = [                                 // x, y, rayon, bas, haut, couleur
  [260, 190, 3, 0, 42, [70, 54, 44]], [370, 190, 3, 0, 42, [70, 54, 44]], [260, 250, 3, 0, 42, [70, 54, 44]], [370, 250, 3, 0, 42, [70, 54, 44]],
  [575, 50, 17, 0, 38, [196, 110, 80]], [575, 50, 27, 46, 128, [52, 128, 92]], [290, 425, 4, 0, 150, [120, 124, 140]], [290, 425, 20, 150, 182, [255, 222, 160]],
];
const TOUR = [[440, 190], [430, 320], [310, 325], [190, 310], [170, 190], [205, 110], [330, 100]];
const o = { x: 130, y: 205, a: -0.3, vg: 0, vd: 0, cg: 0, cd: 0, fin: 0, refus: "", refusT: 0 };
const moi = { x: 262, y: 128, pas: 0, etape: 6, la: false };
const etat = { expression: "neutre", force: 0, style: "singularite", micro: false, demarrage: false, arret: true, verrou: false, suivi: true, volume: 80, suivre: false, dit: "", entendu: "", parleFin: 0, eteint: 0 };
let yeux = null;

const jambes = () => {                          // jean, pull, tête : des cylindres empilés
  if (!moi.la) return [];
  const e = 7 * Math.sin(moi.pas / 11), c = [44, 58, 96], r = [206, 104, 78];
  return [[moi.x + e, moi.y + 7, 6.5, 6, 78, c], [moi.x - e, moi.y - 7, 6.5, 6, 78, c], [moi.x + e, moi.y + 7, 7.5, 0, 7, [225, 225, 232]], [moi.x - e, moi.y - 7, 7.5, 0, 7, [225, 225, 232]],
    [moi.x, moi.y, 12.5, 74, 100, r], [moi.x, moi.y, 15, 100, 142, r], [moi.x, moi.y, 5, 142, 150, [216, 172, 142]], [moi.x, moi.y, 9.5, 149, 172, [216, 172, 142]], [moi.x, moi.y, 10.2, 166, 177, [60, 42, 36]]];
};
function touche(x, y, ux, uy, z0, z1, sortie) {  // le long d'un rayon, tout ce qui occupe les hauteurs z0..z1
  let mur = 1e9, f = 0;
  const m = (d, k) => { if (d > 0 && d < mur) { mur = d; f = k; } };
  if (ux > 1e-9) m((L - x) / ux, 0); if (ux < -1e-9) m(-x / ux, 1); if (uy > 1e-9) m((P - y) / uy, 2); if (uy < -1e-9) m(-y / uy, 3);
  for (const b of boites) {
    if (b[5] < z0 || b[4] > z1) continue;
    const a1 = (b[0] - x) / ux, a2 = (b[0] + b[2] - x) / ux, b1 = (b[1] - y) / uy, b2 = (b[1] + b[3] - y) / uy;
    const e = Math.max(Math.min(a1, a2), Math.min(b1, b2)), s = Math.min(Math.max(a1, a2), Math.max(b1, b2));
    if (s > 0 && e < s && e > 0) sortie.push([e, b[4], b[5], b[6], Math.min(a1, a2) > Math.min(b1, b2) ? 0.82 : 1, s]);
  }
  for (const r of [...ronds, ...jambes()]) {
    if (r[4] < z0 || r[3] > z1) continue;
    const px = r[0] - x, py = r[1] - y, k = px * ux + py * uy, h = Math.abs(px * uy - py * ux);
    if (k > 0 && h < r[2]) { const d = Math.sqrt(r[2] * r[2] - h * h); sortie.push([k - d, r[3], r[4], r[5], 0.62 + 0.4 * d / r[2], k + d]); }
  }
  return [mur, f];
}

/* ---------- lidar ---------- */
let points = [];
function balayer() {
  points = [];
  for (let i = 0; i < 360; i++) {
    const a = i * Math.PI / 180, l = [], [mur] = touche(o.x, o.y, Math.cos(o.a + a), Math.sin(o.a + a), 24, 26, l);
    const d = Math.min(mur, ...l.map((q) => q[0])) + (Math.random() - 0.5) * 1.6;
    if (Math.random() > 0.04) points.push([d * Math.cos(a), d * Math.sin(a)]);
  }
}
const couloir = (s) => { let m = null; for (const [x, y] of points) if (Math.abs(y) <= 20) { const v = s > 0 ? x - CORPS.avant : -x - CORPS.arriere; if (v >= 0 && (m === null || v < m)) m = v; } return m; };
const cote = (s) => { let m = null; for (const [x, y] of points) if (x >= -CORPS.arriere && x <= CORPS.avant && y * s > 0) { const v = Math.abs(y) - CORPS.demi_largeur; if (m === null || v < m) m = v; } return m; };
const rond = (v) => v === null ? null : Math.max(0, Math.round(v));
function autorise(g, d) {
  if (g * d < 0 || (!g && !d)) return "";
  const s = g + d > 0 ? 1 : -1, l = couloir(s), seuil = s > 0 ? STOP_AV : STOP_AR;
  return l !== null && l < seuil ? `obstacle à ${Math.round(l)} cm ${s > 0 ? "devant" : "derrière"} (arrêt sous ${seuil} cm)` : "";
}
function conduire(g, d, duree) {
  const r = autorise(g, d);
  if (r) { o.cg = o.cd = 0; o.refus = r; o.refusT = performance.now(); return r; }
  o.cg = g; o.cd = d; o.fin = performance.now() + duree * 1000; return "";
}

/* ---------- suis-moi : la direction libre la plus proche de la personne ---------- */
let detour = 0;
function suivre(t) {
  const c = Math.cos(-o.a), s = Math.sin(-o.a), dx = moi.x - o.x, dy = moi.y - o.y, px = c * dx - s * dy, py = s * dx + c * dy, loin = Math.hypot(px, py) - 10;
  let a = Math.atan2(py, px) * 180 / Math.PI;
  const obs = points.filter(([x, y]) => Math.hypot(x - px, y - py) > 35 && Math.hypot(x, y) < 150);
  const libre = (h) => { const u = Math.cos(h * Math.PI / 180), v = Math.sin(h * Math.PI / 180); let m = 999; for (const [x, y] of obs) { const k = u * x + v * y; if (k > 0 && Math.abs(u * y - v * x) < 22 && k < m) m = k; } return m - 10; };
  if (loin > 80 && libre(a) < Math.min(loin, 110)) {
    let bon = null;
    for (let e = 5; e <= 80; e += 5) for (const k of [1, -1]) if (libre(a + k * e) >= Math.min(loin, 110)) { const p = e + (detour === -k ? 30 : 0); if (!bon || p < bon[0]) bon = [p, k, a + k * e]; }
    if (bon) { detour = bon[1]; a = bon[2]; }
  } else detour = 0;
  if (Math.abs(a) > 26) { const k = a > 0 ? 1 : -1; conduire(-90 * k, 90 * k, 0.15); } else if (loin > 92) { const b = Math.max(-28, Math.min(28, 1.1 * a)); conduire(95 - b, 95 + b, 0.2); }
  return Math.round(loin);
}

/* ---------- le temps qui passe ---------- */
let avant = performance.now(), dernierScan = 0;
setInterval(() => {
  const t = performance.now(), dt = Math.min(0.1, (t - avant) / 1000); avant = t;
  if (document.hidden) return;
  if (etat.suivre) {                            // la personne se promène autour de la table
    const [cx, cy] = TOUR[moi.etape], d = Math.hypot(cx - moi.x, cy - moi.y), ecart = Math.hypot(moi.x - o.x, moi.y - o.y), v = ecart > 170 ? 0 : 27;
    if (d < 5) moi.etape = (moi.etape + 1) % TOUR.length; else { moi.x += (cx - moi.x) / d * v * dt; moi.y += (cy - moi.y) / d * v * dt; moi.pas += v * dt; }
    etat.distance = suivre(t);
  }
  if (t > o.fin || autorise(o.cg, o.cd)) { if (t <= o.fin && (o.cg || o.cd)) { o.refus = autorise(o.cg, o.cd); o.refusT = t; } o.cg = o.cd = 0; }
  const but = (c) => Math.sign(c) * Math.max(0, Math.abs(c) - 55) * 1.1;
  o.vg += (but(o.cg) - o.vg) * Math.min(1, dt / 0.12); o.vd += (but(o.cd) - o.vd) * Math.min(1, dt / 0.12);
  const v = (o.vg + o.vd) / 2 * dt, x = o.x + v * Math.cos(o.a), y = o.y + v * Math.sin(o.a);
  o.a += (o.vd - o.vg) * dt / 34;
  const plein = (x, y) => x < 30 || y < 30 || x > L - 30 || y > P - 30 || boites.some((b) => b[4] < 30 && x > b[0] - 16 && x < b[0] + b[2] + 16 && y > b[1] - 16 && y < b[1] + b[3] + 16) || ronds.some((r) => r[3] < 30 && Math.hypot(x - r[0], y - r[1]) < r[2] + 15);
  if (!plein(x, y)) { o.x = x; o.y = y; }
  if (t - dernierScan > 100) { dernierScan = t; balayer(); }
  if (yeux) {
    const cote = o.cg === o.cd ? 0 : o.cg > o.cd ? -1 : 1;
    if (cote) yeux.regard.regarde(0.8 * cote, 0.1, 0.4);
    const parle = t < etat.parleFin;
    yeux.regard.choisit(t < etat.force ? etat.expression : parle ? "parle" : etat.eteint ? "dort" : (etat.expression = "neutre"));
    if (parle) yeux.regard.niveau = Math.max(yeux.regard.niveau, Math.abs(Math.sin(t / 137) * Math.sin(t / 345 + 1)));
  }
}, 33);
balayer();

/* ---------- caméras : la pièce vue depuis le ras du sol ---------- */
const LX = 320, LY = 240, cv = document.createElement("canvas"); cv.width = LX; cv.height = LY;
const cx = cv.getContext("2d"), im = cx.createImageData(LX, LY), px = new Uint32Array(im.data.buffer);
function photo(arriere) {
  const a0 = o.a + (arriere ? Math.PI : 0), z = arriere ? 34 : 15, H = arriere ? 118 : 158, F = LX / 2 / Math.tan(51 * Math.PI / 180), ex = o.x + (arriere ? 12 : 8) * Math.cos(a0), ey = o.y + (arriere ? 12 : 8) * Math.sin(a0);
  const pix = (r, g, b, l) => 0xff000000 | Math.min(255, b * l + 9) << 16 | Math.min(255, g * l + 6) << 8 | Math.min(255, r * l + 5);
  const lampe = (x, y) => 0.20 + 1.15 / (1 + ((x - 290) ** 2 + (y - 400) ** 2) / 26000) + 0.30 / (1 + ((x - ex) ** 2 + (y - ey) ** 2) / 9000);
  for (let i = 0; i < LX; i++) {
    const u = (i + 0.5 - LX / 2) / F, n = Math.hypot(1, u), ang = a0 - Math.atan(u), ux = Math.cos(ang), uy = Math.sin(ang), l = [], [mur, f] = touche(ex, ey, ux, uy, 0, 300, l);
    for (let j = 0; j < LY; j++) {              // mur, sol, plafond
      const t = (H - j - 0.5) / F / n; let c;       // pente du regard
      const dz = t * mur + z;
      if (dz >= 0 && dz < 245) {
        const hx = ex + ux * mur, hy = ey + uy * mur, q = f < 2 ? hy : hx, k = lampe(hx, hy) * (f < 2 ? 0.86 : 1);
        if (f === 3 && q > 180 && q < 330 && dz > 95 && dz < 205) { const c2 = Math.abs(q - 255) < 3 || Math.abs(dz - 150) < 3; c = c2 ? pix(120, 126, 150, 0.7) : pix(18 + (dz - 95) * 0.28, 32 + (dz - 95) * 0.36, 84 + (dz - 95) * 0.62, 0.85); }   // fenêtre, la nuit
        else c = dz < 9 ? pix(190, 190, 205, k * 0.75) : pix(122, 126, 164, k * (0.9 + 0.1 * Math.sin(q / 23)));
      } else {
        const d = (dz < 0 ? -z : 245 - z) / t, x = ex + ux * d, y = ey + uy * d, k = lampe(x, y);
        if (dz < 0) { const la = Math.floor(y / 15), jo = y / 15 - la < 0.05 || (x + la * 47) / 90 % 1 < 0.008; const tapis = Math.hypot((x - 315) / 1.5, y - 220) < 88; c = tapis ? pix(74, 66, 138, k * (Math.hypot((x - 315) / 1.5, y - 220) > 80 ? 1.25 : 0.95)) : pix(150, 104, 70, k * (jo ? 0.55 : 0.84 + 0.16 * Math.sin(la * 12.9 + x / 40))); }
        else c = pix(96, 98, 124, k * 0.8);
      }
      px[j * LX + i] = c;
    }
    l.sort((p, q) => q[0] - p[0]);
    for (const [d, b, h, c, s, fin] of l) {
      const e = Math.max(d, 4), hx = ex + ux * e, hy = ey + uy * e, k = (c[0] === 255 ? 1.5 : lampe(hx, hy)) * s, haut = Math.round(H - (h - z) / e * F * n), bas = Math.round(H - (b - z) / e * F * n);
      for (let j = Math.max(0, haut); j < Math.min(LY, bas); j++) px[j * LX + i] = pix(c[0], c[1], c[2], k * (j - haut < 2 ? 1.25 : 1));
      if (h < z) { const loin = Math.round(H - (h - z) / fin * F * n); for (let j = Math.max(0, loin); j < Math.min(LY, haut); j++) px[j * LX + i] = pix(c[0], c[1], c[2], k * 1.2); }      // dessus
      if (b > z) { const loin = Math.round(H - (b - z) / fin * F * n); for (let j = Math.max(0, bas); j < Math.min(LY, loin); j++) px[j * LX + i] = pix(c[0], c[1], c[2], k * 0.45); }   // dessous
    }
  }
  cx.putImageData(im, 0, 0);
  return new Promise((r) => cv.toBlob(r, "image/jpeg", 0.86));
}

/* ---------- ce qu'il répond (phrases écrites d'avance : pas d'IA dans la démonstration) ---------- */
const PHRASES = [
  [/bonjour|salut|hello|coucou|bonsoir/i, "Bonjour ! Ici, je suis ma version simulée. Essaie donc la manette.", "content"],
  [/qui es|ton nom|t'appelle|présente/i, "Je suis Orion, un robot à roues fabriqué par Mathieu. Mes yeux sont des trous noirs, mais je suis gentil.", "content"],
  [/ça va|comment vas/i, "Très bien. Le lidar tourne, les roues aussi, et la pièce est bien rangée.", "content"],
  [/suis[- ]moi|viens/i, "Je te suis !", "content", () => demarrerSuivi()],
  [/stop|arrête|halte|attends/i, "Je m'arrête.", "neutre", () => arreter()],
  [/yeux|regard/i, "Le disque de lumière tourne autour de ma pupille, et sa courbe est un vrai calcul.", "parle"],
  [/éteins|dors|dodo|nuit/i, "En vrai, je te demanderais d'abord confirmation. Ici, je fais juste semblant de dormir.", "dort"],
  [/triste|désolé/i, "Courage. Je reste à côté de toi.", "triste"],
];
function repondre(texte) {
  const p = PHRASES.find((q) => q[0].test(texte)) || [0, "Dans cette démonstration, je n'ai que quelques phrases. Le vrai Orion, lui, discute vraiment à voix haute.", "reflechit"];
  etat.entendu = texte; etat.dit = p[1]; etat.parleFin = performance.now() + 900 + p[1].length * 55; p[3]?.();
  setTimeout(() => { etat.expression = p[2]; etat.force = performance.now() + (p[2] === "dort" ? 5000 : 2600); }, etat.parleFin - performance.now());
}
function demarrerSuivi() { if (!etat.suivre) { Object.assign(moi, { la: true, x: o.x + 115 * Math.cos(o.a), y: o.y + 115 * Math.sin(o.a) }); moi.x = borne(moi.x, 60, L - 60); moi.y = borne(moi.y, 70, P - 150); const prix = (q) => Math.hypot(q[0] - moi.x, q[1] - moi.y) + (Math.hypot(q[0] - o.x, q[1] - o.y) < 120 ? 999 : 0); moi.etape = TOUR.reduce((m, q, i) => prix(q) < prix(TOUR[m]) ? i : m, 0); etat.suivre = true; } }
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
function arreter() { etat.suivre = false; o.cg = o.cd = 0; }

/* ---------- les demandes de l'application ---------- */
const vrai = window.fetch.bind(window), json = (d) => new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
window.fetch = async (u, q = {}) => {
  const a = new URL(u, location.href);
  if (!a.pathname.startsWith("/api/")) return vrai(u, q);
  const c = q.body ? JSON.parse(q.body) : {}, t = performance.now();
  switch (a.pathname) {
    case "/api/camera": return new Response(await photo(a.searchParams.get("cam") === "arriere"));
    case "/api/lidar/carte": {
      let pp = null; for (const [x, y] of points) { const d = Math.hypot(x, y); if (!pp || d < pp.cm) pp = { cm: d, angle: Math.atan2(y, x) * 180 / Math.PI }; }
      return json({ points, corps: CORPS, lidar_ok: true, tours_s: 10, libre_devant_cm: rond(couloir(1)), libre_derriere_cm: rond(couloir(-1)), libre_gauche_cm: rond(cote(1)), libre_droite_cm: rond(cote(-1)), plus_proche: pp, arret_devant_cm: STOP_AV, arret_derriere_cm: STOP_AR, dernier_refus: t - o.refusT < 4000 ? o.refus : "" });
    }
    case "/api/etat": return json({
      voix: { connecte: true, micro: etat.micro, ecoute: false, parle: t < etat.parleFin, mode_claude: false, minutes: 0, minutes_max: 60, phrase_entendue: etat.entendu, phrase_orion: etat.dit },
      arduino: true, moteurs_deverrouilles: etat.verrou, micro_branche: true, volume: etat.volume, temp: 48, alim: "ok",
      yeux: { branches: true, expression: etat.expression, style: etat.style, suivi: etat.suivi, visage: etat.suivre }, suivre: { actif: etat.suivre, distance_cm: etat.distance ?? 100 }, micro_demarrage: etat.demarrage, arret_auto: etat.arret });
    case "/api/move": { etat.suivre = false; const r = conduire(c.left | 0, c.right | 0, 0.5); return json({ ok: !r, raison: r }); }
    case "/api/stop": arreter(); return json({ ok: true });
    case "/api/dire": repondre(c.texte); return json({ ok: true });
    case "/api/suivre": c.actif ? demarrerSuivi() : arreter(); return json({ ok: true, raison: "" });
    case "/api/yeux":
      if (c.geste) yeux?.regard[c.geste === "clin" ? "clin" : "roule"]();
      if (EXPRESSIONS[c.expression]) { etat.expression = c.expression; etat.force = t + (c.duree || 6) * 1000; }
      if (c.style) { etat.style = c.style; document.getElementById("yeux-direct")?.setAttribute("data-style", c.style); }
      return json({ ok: true });
    case "/api/micro": etat.micro = c.actif; if (c.actif) { etat.dit = "Le micro est factice ici : rien n'est écouté. Écris-moi plutôt."; } return json({ ok: true });
    case "/api/micro-demarrage": etat.demarrage = c.actif; return json({ ok: true });
    case "/api/arret-auto": etat.arret = c.actif; return json({ ok: true });
    case "/api/verrou": etat.verrou = c.ouvert; return json({ ok: true });
    case "/api/suivi": etat.suivi = c.actif; return json({ ok: true });
    case "/api/volume": etat.volume = c.volume; return json({ volume: c.volume });
    case "/api/systeme/poweroff": case "/api/systeme/reboot": etat.eteint = 1; arreter(); setTimeout(() => { etat.eteint = 0; Object.assign(o, { x: 130, y: 205, a: -0.3 }); }, 6000); return json({ ok: true });
  }
  return json({ ok: true });
};
window.orionDemo = { o, moi, etat, repondre };
animer(document.getElementById("oeil-g"), document.getElementById("oeil-d")).then((y) => { yeux = y; }).catch(() => { document.getElementById("yeux-direct").hidden = true; });
