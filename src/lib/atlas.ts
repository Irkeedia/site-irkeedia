import { Renderer, Camera, Transform, Program, Mesh, Plane, Texture, Vec2, Vec3, Quat } from "ogl";
import { boucle, Cadence, niveau } from "./qualite";
import { Ressort, borne, mix } from "./ressort";

/** L'atlas : tous les projets en suspension. Trois figures (sphère, vague, spirale), un seul vol de ressorts. */
const V = /* glsl */ `#version 300 es
precision highp float;
in vec3 position; in vec2 uv;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform vec2 uTaille; uniform float uCourbe, uSurvol, uT;
out vec2 vUv; out float vZ;
void main(){
  vUv=uv;
  vec3 p=vec3(position.xy*uTaille,0.);
  p.z-=uCourbe*dot(p.xy,p.xy);
  p.z+=sin(uv.x*6.28+uT*2.)*.02*uSurvol;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vZ=-mv.z;
  gl_Position=projectionMatrix*mv;
}`;
const F = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tMap; uniform vec2 uTaille; uniform float uPret, uLoin, uPres, uSurvol, uGris; uniform vec3 uFond;
in vec2 vUv; in float vZ; out vec4 sortie;
float galbe(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; vec2 m=max(q,0.); float d=pow(pow(m.x,2.6)+pow(m.y,2.6),1./2.6); return d+min(max(q.x,q.y),0.)-r; }
void main(){
  vec2 p=(vUv-.5)*uTaille;
  float d=galbe(p,uTaille*.5,.13*uTaille.x);
  float aa=fwidth(d);
  float a=1.-smoothstep(-aa,aa,d);
  if(a<.02) discard;
  bool dos=!gl_FrontFacing;
  vec2 uv=dos?vec2(1.-vUv.x,vUv.y):vUv;
  uv=(uv-.5)*(1.-.07*uSurvol)+.5;
  vec3 c=mix(vec3(.84,.88,.95),texture(tMap,uv,dos?2.5:0.).rgb,uPret);
  float prof=smoothstep(uPres,uLoin,vZ);
  c=mix(c,uFond,prof*(dos?.86:.72));
  c=mix(c,uFond,uGris);
  sortie=vec4(c,a);
}`;

export interface Fiche { slug: string; image: string; categorie: string }
type Pose = { p: Vec3; q: Quat; s: number };

export function creerAtlas(canvas: HTMLCanvasElement, zone: HTMLElement, fiches: Fiche[], evt: { survol(i: number, x: number, y: number): void; clic(i: number, r: DOMRect): void }) {
  const q = niveau();
  if (!q) return null;
  const renderer = new Renderer({ canvas, alpha: true, antialias: true, dpr: 1, powerPreference: "high-performance" });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const camera = new Camera(gl, { fov: 34, near: 0.1, far: 80 });
  const scene = new Transform(), monde = new Transform();
  monde.setParent(scene);
  const geo = new Plane(gl, { width: 1, height: 1, widthSegments: 10, heightSegments: 8 });
  const uPres = { value: 6 }, uLoin = { value: 14 };
  const cartes = fiches.map((f, i) => {
    const tex = new Texture(gl, { generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, anisotropy: 4 });
    const pr = new Program(gl, {
      vertex: V, fragment: F, transparent: true, cullFace: false as any,
      uniforms: { tMap: { value: tex }, uTaille: { value: new Vec2(1.6, 1) }, uCourbe: { value: 0.03 }, uSurvol: { value: 0 }, uT: { value: 0 }, uPret: { value: 0 }, uPres, uLoin, uGris: { value: 0 }, uFond: { value: [0.953, 0.961, 0.98] } },
    });
    const m = new Mesh(gl, { geometry: geo, program: pr, frustumCulled: false });
    m.setParent(monde);
    return { f, i, m, tex, u: pr.uniforms, charge: false, visible: true, survol: new Ressort(0, 0, 110, 13), ech: new Ressort(0, 1, 60, 11),
      x: new Ressort((Math.random() - 0.5) * 22, 0, 34, 8.5), y: new Ressort((Math.random() - 0.5) * 14, 0, 34, 8.5), z: new Ressort(-14 + Math.random() * 6, 0, 34, 8.5),
      q0: new Quat(), vise: new Quat(), retard: 0 };
  });

  let figure: "sphere" | "vague" | "spirale" = "sphere", filtre = "tout", L = 1, H = 1, mobile = false, dist = 12, t0 = 0;
  const regard = (p: Vec3, vers: Vec3) => { const o = new Transform(); o.position.copy(p); o.lookAt(vers); return new Quat().copy(o.quaternion as any); };
  const poses = (n: number): Pose[] => {
    const r: Pose[] = [];
    for (let i = 0; i < n; i++) {
      if (figure !== "vague" && n < 9) {
        /* Peu de cartes : un manège */
        const a = (i / n) * Math.PI * 2, R = (mobile ? 1.5 : 2.2) + n * (mobile ? 0.06 : 0.12);
        const p = new Vec3(Math.sin(a) * R, Math.sin(a * 2) * (figure === "spirale" ? 0.9 : 0.25), Math.cos(a) * R);
        r.push({ p, q: regard(p, new Vec3(p[0] * 2, p[1], p[2] * 2)), s: mobile ? 1.0 : 1.55 });
      } else if (figure === "sphere") {
        const R = mobile ? 2.12 : 3.3, gold = Math.PI * (3 - Math.sqrt(5));
        const y = n === 1 ? 0 : 1 - ((i + 0.5) / n) * 2, rr = Math.sqrt(1 - y * y), a = gold * i;
        const p = new Vec3(Math.cos(a) * rr * R, y * R * 0.96, Math.sin(a) * rr * R);
        r.push({ p, q: regard(p, new Vec3(p[0] * 2, p[1] * 2, p[2] * 2)), s: (mobile ? 0.7 : 1.02) * borne(Math.sqrt(26 / n), 1, 1.5) });
      } else if (figure === "vague") {
        const col = Math.min(n, mobile ? 3 : Math.min(6, Math.max(3, Math.ceil(Math.sqrt(n * 1.6))))), lig = Math.ceil(n / col);
        const vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist, vl = vh * (L / H);
        const k = Math.min(1.5, (vl * 0.93) / (col * 1.84), (vh * (mobile ? 0.68 : 0.76)) / (lig * 1.2));
        const px = 1.84 * k, py = 1.2 * k;
        const c = i % col, l = Math.floor(i / col), manque = l === lig - 1 ? (lig * col - n) / 2 : 0;
        const x = (c + manque - (col - 1) / 2) * px, y = ((lig - 1) / 2 - l) * py + vh * (mobile ? 0.1 : 0.05);
        const z = (Math.sin(x * 0.62) * 0.55 + Math.cos(y * 0.8) * 0.4) * (mobile ? 0.4 : 0.8);
        const n2 = new Quat(); n2.fromEuler({ 0: Math.sin(y * 0.8) * 0.18, 1: -Math.cos(x * 0.62) * 0.3, 2: 0, order: "YXZ", length: 3, x: Math.sin(y * 0.8) * 0.18, y: -Math.cos(x * 0.62) * 0.3, z: 0 } as any);
        r.push({ p: new Vec3(x, y, z), q: n2, s: k });
      } else {
        const tours = mobile ? 2.6 : 2.4, a = (i / Math.max(1, n)) * Math.PI * 2 * tours, R = mobile ? 1.75 : 3.5;
        const p = new Vec3(Math.sin(a) * R, (0.5 - i / Math.max(1, n - 1)) * (mobile ? 5.4 : 4.9), Math.cos(a) * R);
        r.push({ p, q: regard(p, new Vec3(p[0] * 2, p[1], p[2] * 2)), s: mobile ? 0.66 : 0.95 });
      }
    }
    return r;
  };
  const ranger = () => {
    const vis = cartes.filter((c) => filtre === "tout" || c.f.categorie === filtre);
    const ps = poses(vis.length);
    cartes.forEach((c) => {
      const k = vis.indexOf(c);
      c.visible = k >= 0;
      c.ech.but = k >= 0 ? ps[k].s : 0;
      if (k >= 0) { c.x.but = ps[k].p[0]; c.y.but = ps[k].p[1]; c.z.but = ps[k].p[2]; c.vise.copy(ps[k].q); }
      c.retard = Math.max(0, k) * 0.016;
    });
    t0 = performance.now() / 1000;
  };
  const charger = () => cartes.forEach((c, k) => {
    if (c.charge) return; c.charge = true;
    setTimeout(() => {
      const img = new Image(); img.decoding = "async";
      img.onload = () => { c.tex.image = img; const d = performance.now(); const f = () => { c.u.uPret.value = borne((performance.now() - d) / 450); if (c.u.uPret.value < 1) requestAnimationFrame(f); }; f(); };
      img.src = c.f.image;
    }, k * 45);
  });

  const cadence = new Cadence(() => taille(), 1.75);
  const taille = () => {
    L = canvas.clientWidth; H = canvas.clientHeight; const m = L < 760;
    renderer.dpr = cadence.dpr; renderer.setSize(L, H); canvas.style.width = canvas.style.height = "";
    camera.perspective({ aspect: L / H });
    const chg = m !== mobile; mobile = m;
    dist = mobile ? 11.5 : Math.max(12.4, 9.6 / (L / H) * 1.75);
    uPres.value = dist - (mobile ? 1.5 : 2.2); uLoin.value = dist + (mobile ? 3.4 : 4.4);
    if (chg || figure === "vague") ranger();
  };

  /* Prise en main : on fait tourner, ça garde son élan */
  let ry = -0.4, rx = 0.12, vy = 0.12, vx = 0, tenu = false, px = 0, py = 0, parcours = 0, sx = -9, sy = -9, sur = -1, tactileEnCours = false;
  zone.addEventListener("pointerdown", (e) => { if ((e.target as HTMLElement) !== canvas) return; tenu = true; parcours = 0; px = e.clientX; py = e.clientY; tactileEnCours = e.pointerType === "touch"; canvas.setPointerCapture(e.pointerId); });
  zone.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    sx = ((e.clientX - r.left) / r.width) * 2 - 1; sy = -(((e.clientY - r.top) / r.height) * 2 - 1);
    if ((e.target as HTMLElement) !== canvas) sx = -9;
    if (!tenu) return;
    const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; parcours += Math.abs(dx) + Math.abs(dy);
    vy = mix(vy, dx * 0.32, 0.5); ry += dx * 0.0052;
    if (!tactileEnCours) { vx = mix(vx, dy * 0.2, 0.5); rx = borne(rx + dy * 0.0036, -0.9, 0.9); }
  });
  const lacher = () => { tenu = false; };
  zone.addEventListener("pointerup", () => { if (tenu && parcours < 8 && sur >= 0) evt.clic(sur, rectDe(sur)); lacher(); });
  zone.addEventListener("pointercancel", lacher);
  zone.addEventListener("pointerleave", () => { sx = -9; });

  const v = new Vec3();
  const coins = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const ecran = (c: (typeof cartes)[0]) => coins.map(([a, b]) => { v.set(a * 1.6, b, 0); v.applyMatrix4(c.m.worldMatrix); camera.project(v); return [v[0], v[1], v[2]]; });
  const rectDe = (i: number) => {
    const e = ecran(cartes[i]), r = canvas.getBoundingClientRect();
    const xs = e.map((k) => r.left + ((k[0] + 1) / 2) * r.width), ys = e.map((k) => r.top + ((1 - k[1]) / 2) * r.height);
    return new DOMRect(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  };
  const dans = (e: number[][], x: number, y: number) => { let s = 0; for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4]; const k = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (i === 0) s = Math.sign(k); else if (Math.sign(k) !== s) return false; } return true; };

  const ouv = new Ressort(0, 0, 20, 8);
  const stop = boucle(zone, (t, dt) => {
    charger(); cadence.image(dt);
    ouv.but = 1; ouv.pas(dt);
    if (!tenu) {
      const croisiere = figure === "vague" ? 0 : 0.1 * (sur >= 0 ? 0.15 : 1);
      vy = mix(vy, croisiere, 1 - Math.exp(-dt * 1.6)); vx *= Math.exp(-dt * 3);
      ry += vy * dt; rx = borne(rx + vx * dt, -0.9, 0.9);
      if (figure === "vague") { ry = mix(ry, Math.round(ry / (Math.PI * 2)) * Math.PI * 2 + (sx > -2 ? sx * 0.22 : 0), 1 - Math.exp(-dt * 2.4)); rx = mix(rx, sx > -2 ? -sy * 0.12 : 0, 1 - Math.exp(-dt * 2.4)); }
      else rx = mix(rx, 0.1, 1 - Math.exp(-dt * 0.5));
    }
    monde.rotation.set(rx, ry, 0);
    camera.position.set(0, 0, dist + (1 - ouv.x) * 6);
    const now = performance.now() / 1000;
    let mieux = -1, zmin = 9;
    cartes.forEach((c) => {
      if (now - t0 > c.retard) { c.x.pas(dt); c.y.pas(dt); c.z.pas(dt); c.ech.pas(dt); c.q0.slerp(c.vise, 1 - Math.exp(-dt * 4.5)); }
      c.survol.but = c.i === sur ? 1 : 0; c.survol.pas(dt);
      const e = c.ech.x * (1 + 0.2 * c.survol.x);
      c.m.visible = e > 0.02;
      const l = Math.hypot(c.x.x, c.y.x, c.z.x) || 1, av = c.survol.x * 0.28;
      const bal = Math.sin(t * 0.7 + c.i * 1.7) * 0.05;
      c.m.position.set(c.x.x + (figure === "vague" ? 0 : (c.x.x / l) * av), c.y.x + bal, c.z.x + (figure === "vague" ? av : (c.z.x / l) * av));
      c.m.quaternion.copy(c.q0 as any);
      c.m.scale.set(e);
      c.u.uSurvol.value = c.survol.x; c.u.uT.value = t;
    });
    scene.updateMatrixWorld(); camera.updateMatrixWorld();
    if (sx > -2 && !tenu) cartes.forEach((c) => { if (!c.visible) return; const e = ecran(c); const z = (e[0][2] + e[2][2]) / 2; if (z < zmin && dans(e, sx, sy)) { zmin = z; mieux = c.i; } });
    /* Une carte vue de dos, très loin derrière, ne se sélectionne pas */
    if (mieux >= 0) { v.set(0, 0, 0); v.applyMatrix4(cartes[mieux].m.worldMatrix); if (figure !== "vague" && v[2] < -0.6) mieux = -1; }
    sur = mieux;
    canvas.style.cursor = tenu ? "grabbing" : sur >= 0 ? "pointer" : "grab";
    evt.survol(sur, sx, sy);
    renderer.render({ scene, camera });
  }, "5%");
  new ResizeObserver(taille).observe(canvas);
  taille(); ranger();
  return {
    figure(f: typeof figure) { figure = f; vy += 1.6; ranger(); },
    filtre(f: string) { filtre = f; vy += 0.8; ranger(); },
    /** Sur écran tactile : touche une carte sans survol préalable */
    toucher(x: number, y: number) { const r = canvas.getBoundingClientRect(); const X = ((x - r.left) / r.width) * 2 - 1, Y = -(((y - r.top) / r.height) * 2 - 1); let m = -1, z = 9; cartes.forEach((c) => { if (!c.visible) return; const e = ecran(c); const k = (e[0][2] + e[2][2]) / 2; if (k < z && dans(e, X, Y)) { z = k; m = c.i; } }); return m; },
    stop,
  };
}
