import { Renderer, Camera, Transform, Program, Mesh, Plane, Texture, Vec2 } from "ogl";
import { boucle, Cadence, niveau } from "./qualite";
import { Ressort, borne, lisse, mix } from "./ressort";

/** La bobine : les écrans s'enroulent sur un tambour vertical qui tourne avec le défilement. */
const V = /* glsl */ `#version 300 es
precision highp float;
in vec3 position; in vec2 uv;
uniform mat4 viewMatrix, projectionMatrix;
uniform float uAngle, uRayon, uVit, uHaut, uX, uY;
uniform vec2 uTaille, uIncl;
out vec2 vUv; out float vLum;
void main(){
  vUv=uv;
  vec3 p=position; p.xy*=uTaille;
  float th=uAngle+p.y/uRayon;
  float vague=sin(uv.x*3.14159)*uVit*.22;
  vec3 q=vec3(p.x, sin(th)*(uRayon+vague), cos(th)*(uRayon+vague)-uRayon);
  q.z+= p.x*uIncl.x*.35 - abs(uVit)*.35*(p.x*p.x)/(uTaille.x*uTaille.x);
  q.x+=uX; q.y+=uY;
  vLum=smoothstep(1.35,.1,abs(th));
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
}`;
const F = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tMap; uniform vec2 uTaille, uPt; uniform float uVit, uPret, uSurvol;
in vec2 vUv; in float vLum; out vec4 sortie;
float galbe(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; vec2 m=max(q,0.); float d=pow(pow(m.x,2.6)+pow(m.y,2.6),1./2.6); return d+min(max(q.x,q.y),0.)-r; }
void main(){
  vec2 p=(vUv-.5)*uTaille;
  float d=galbe(p,uTaille*.5,.26);
  float aa=fwidth(d);
  float a=1.-smoothstep(-aa,aa,d);
  if(a<.01) discard;
  vec2 c=(vUv-.5)*(1.-.05*uSurvol)+.5+(uPt*.012*uSurvol);
  float k=uVit*.012;
  vec3 col=vec3(texture(tMap,c+vec2(0.,k)).r,texture(tMap,c).g,texture(tMap,c-vec2(0.,k)).b);
  float reflet=smoothstep(.0,.5,1.-length((vUv-.5-uPt*.5)*vec2(1.,.7)))*.10*uSurvol;
  col+=reflet;
  col=mix(vec3(.07,.09,.16),col,uPret);
  col*=.12+.88*vLum;
  float bord=smoothstep(-.018,-.0,d);
  col+=bord*.16*vLum;
  sortie=vec4(col,a*smoothstep(0.,.25,vLum));
}`;

export function creerBobine(canvas: HTMLCanvasElement, zone: HTMLElement, images: string[], surClic: (i: number) => void) {
  const q = niveau();
  if (!q) return null;
  const renderer = new Renderer({ canvas, alpha: true, antialias: true, dpr: 1, powerPreference: "high-performance" });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const camera = new Camera(gl, { fov: 30, near: 0.1, far: 60 });
  camera.position.z = 11;
  const scene = new Transform();
  const geo = new Plane(gl, { width: 1, height: 1, widthSegments: 24, heightSegments: q === 2 ? 48 : 28 });
  const plans = images.map((src) => {
    const tex = new Texture(gl, { generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, anisotropy: 8 });
    const pret = { value: 0 };
    const programme = new Program(gl, {
      vertex: V, fragment: F, transparent: true, cullFace: false as any, depthTest: true,
      uniforms: { tMap: { value: tex }, uAngle: { value: 0 }, uRayon: { value: 4 }, uVit: { value: 0 }, uTaille: { value: new Vec2(1, 1) }, uIncl: { value: new Vec2() }, uPt: { value: new Vec2() }, uPret: pret, uSurvol: { value: 0 }, uX: { value: 0 }, uY: { value: 0 }, uHaut: { value: 1 } },
    });
    const m = new Mesh(gl, { geometry: geo, program: programme, frustumCulled: false });
    m.setParent(scene);
    return { m, tex, pret, src, charge: false, u: programme.uniforms, survol: new Ressort(0, 0, 90, 14) };
  });
  const charger = (i: number) => {
    const p = plans[i];
    if (!p || p.charge) return;
    p.charge = true;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { p.tex.image = img; let t0 = performance.now(); const f = () => { p.pret.value = borne((performance.now() - t0) / 500); if (p.pret.value < 1) requestAnimationFrame(f); }; f(); };
    img.src = p.src;
  };

  let L = 1, H = 1, l = 1, h = 1, cx = 0, cy = 0, ml = 1, mh = 1;
  const cadence = new Cadence(() => taille());
  const taille = () => {
    L = canvas.clientWidth; H = canvas.clientHeight;
    renderer.dpr = cadence.dpr; renderer.setSize(L, H);
    canvas.style.width = canvas.style.height = "";
    camera.perspective({ aspect: L / H });
    mh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z; ml = mh * (L / H);
    const mobile = L < 900;
    l = mobile ? Math.min(ml * 0.9, mh * 0.46 * 1.6) : Math.min(ml * 0.56, mh * 0.66 * 1.6);
    h = l / 1.6;
    cx = mobile ? 0 : ml / 2 - l / 2 - ml * 0.045;
    cy = mobile ? mh * 0.17 : 0;
  };
  const pos = new Ressort(0, 0, 70, 15);
  const ptx = new Ressort(0, 0, 40, 10), pty = new Ressort(0, 0, 40, 10);
  let progres = 0, vit = 0, dedans = false, rect = { x: 0, y: 0, w: 1, h: 1 };
  zone.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / L) * ml - ml / 2 - cx, y = -(((e.clientY - r.top) / H) * mh - mh / 2) - cy;
    dedans = Math.abs(x) < l / 2 && Math.abs(y) < h / 2;
    ptx.but = borne(x / (l / 2), -1, 1); pty.but = borne(y / (h / 2), -1, 1);
    zone.style.cursor = dedans ? "pointer" : "";
  });
  zone.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / L) * ml - ml / 2 - cx, y = -(((e.clientY - r.top) / H) * mh - mh / 2) - cy;
    if (Math.abs(x) < l / 2 && Math.abs(y) < h / 2) surClic(Math.round(pos.x));
  });
  const stop = boucle(zone, (_t, dt) => {
    cadence.image(dt);
    /* Crans doux : le tambour colle un peu à chaque écran */
    const b = Math.floor(progres), f = progres - b;
    pos.but = b + lisse(0.12, 0.88, f);
    const av = pos.x;
    pos.pas(dt); ptx.pas(dt); pty.pas(dt);
    vit = mix(vit, (pos.x - av) / Math.max(dt, 0.001), 0.15);
    const R = h * 1.18, pasA = L < 900 ? 1.3 : 1.14;
    plans.forEach((p, i) => {
      const d = i - pos.x;
      if (Math.abs(d) < 2.2) charger(i);
      p.m.visible = Math.abs(d) < 1.45;
      p.survol.but = dedans && Math.abs(d) < 0.3 ? 1 : 0;
      p.survol.pas(dt);
      p.u.uAngle.value = -d * pasA;
      p.u.uRayon.value = R;
      p.u.uVit.value = borne(vit * 0.5, -1.4, 1.4);
      p.u.uTaille.value.set(l, h);
      p.u.uIncl.value.set(ptx.x * 0.5 * p.survol.x, 0);
      p.u.uPt.value.set(ptx.x, pty.x);
      p.u.uSurvol.value = p.survol.x;
      p.u.uX.value = cx; p.u.uY.value = cy;
    });
    renderer.render({ scene, camera });
  }, "40%");
  new ResizeObserver(taille).observe(canvas);
  taille();
  charger(0); charger(1);
  return {
    progres(p: number) { progres = p; },
    /** Rectangle, en pixels, de l'écran actif (pour l'élément partagé) */
    rect() { rect = { w: (l / ml) * L, h: (h / mh) * H, x: ((cx + ml / 2 - l / 2) / ml) * L, y: ((mh / 2 - cy - h / 2) / mh) * H }; return rect; },
    stop,
  };
}
