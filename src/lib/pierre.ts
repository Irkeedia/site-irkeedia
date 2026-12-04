import { Renderer, Camera, Transform, Program, Mesh, Geometry, RenderTarget, Texture, Triangle, Vec3 } from "ogl";
import { boucle, Cadence, niveau, tactile } from "./qualite";
import { Ressort, borne, lisse } from "./ressort";

/**
 * La pierre : le saphir du logo, en verre vivant.
 * Un seul maillage (une sphère) sculpté par une superquadrique : selon l'exposant p, il devient
 * diamant (p≈1), goutte (p=2), galet cubique (p=5) ou étoile creuse (p<1), sans jamais casser la courbe.
 * Le verre réfracte une copie de la scène (fond + titre), avec dispersion des couleurs.
 */

const FORMES = [1.14, 2.1, 4.6, 0.8];

const SOMMETS = /* glsl */ `#version 300 es
precision highp float;
in vec3 position;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform mat3 normalMatrix;
uniform float uP, uBruit, uT;
out vec3 vN, vPos;
float onde(vec3 d){ return sin(d.x*2.3+uT*1.1)*sin(d.y*2.7-uT*.9)+.6*sin(d.z*3.1+uT*.7+d.x*1.7); }
vec3 forme(vec3 d){
  vec3 a=abs(d)+1e-4;
  float r=pow(pow(a.x,uP)+pow(a.y,uP)+pow(a.z,uP),-1./uP);
  return d*r*(1.+uBruit*onde(d));
}
void main(){
  vec3 d=normalize(position);
  vec3 u=normalize(abs(d.y)<.99?cross(d,vec3(0,1,0)):cross(d,vec3(1,0,0)));
  vec3 w=cross(d,u);
  float e=.018;
  vec3 p=forme(d);
  vec3 n=cross(forme(normalize(d+w*e))-forme(normalize(d-w*e)),forme(normalize(d+u*e))-forme(normalize(d-u*e)));
  if(dot(n,d)<0.) n=-n;
  vN=normalize(normalMatrix*n);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vPos=mv.xyz;
  gl_Position=projectionMatrix*mv;
}`;

const DOS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vN; out vec4 sortie;
void main(){ sortie=vec4(normalize(vN)*.5+.5,1.); }`;

const FOND = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tTitre; uniform vec2 uRes; uniform float uT; uniform vec3 uFond;
in vec2 vUv; out vec4 sortie;
void main(){
  vec2 q=vUv; q.x*=uRes.x/uRes.y;
  float a=.5+.5*sin(q.x*1.6+uT*.25+sin(q.y*2.2-uT*.18)*1.2);
  float b=.5+.5*sin(q.y*2.1-uT*.2+sin(q.x*1.7+uT*.22)*1.1);
  vec3 c=uFond;
  c=mix(c,vec3(.62,.76,1.),.42*a*smoothstep(.1,.95,vUv.y));
  c=mix(c,vec3(.58,.95,.84),.36*b*smoothstep(.9,.1,vUv.y));
  float t=texture(tTitre,vUv).a;
  c=mix(c,vec3(.02,.03,.09),t);
  sortie=vec4(c,1.);
}`;
const PLEIN = /* glsl */ `#version 300 es
in vec2 uv; in vec2 position; out vec2 vUv;
void main(){ vUv=uv; gl_Position=vec4(position,0.,1.); }`;

const VERRE = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tScene, tDos;
uniform vec2 uRes; uniform float uT, uPlonge, uForce; uniform vec3 uNuit;
in vec3 vN, vPos; out vec4 sortie;
#define N_ECH NECH
vec3 studio(vec3 r){
  float a=smoothstep(.55,.95,r.y)*smoothstep(-.9,-.1,r.x+.4);
  float b=smoothstep(.80,.97,dot(r,normalize(vec3(-.7,.35,.6))));
  float c=smoothstep(.90,.99,dot(r,normalize(vec3(.85,-.2,.45))));
  float bande=smoothstep(.06,.0,abs(r.y-.18+.12*r.x))*.5;
  return vec3(1.)*(a*.55+b*1.1+bande)+vec3(.6,1.,.88)*c*.9;
}
void main(){
  vec3 N=normalize(vN), V=normalize(-vPos);
  vec2 uv=gl_FragCoord.xy/uRes;
  vec3 Nd=texture(tDos,uv).xyz*2.-1.;
  vec3 n=normalize(N-Nd*.55);
  float face=clamp(dot(N,V),0.,1.);
  float fres=pow(1.-face,3.2);
  float bruit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  vec3 c=vec3(0.), poids=vec3(0.);
  for(int i=0;i<N_ECH;i++){
    float t=(float(i)+bruit)/float(N_ECH);
    vec3 r=refract(-V,n,1./mix(1.16,1.36,t));
    vec3 w=vec3(smoothstep(.62,.0,t),1.-abs(t-.5)*2.,smoothstep(.38,1.,t))+.04;
    c+=w*texture(tScene,uv+r.xy*uForce*(.9+.35*t)).rgb; poids+=w;
  }
  c/=poids;
  float ep=1.-face;
  vec3 teinte=mix(vec3(.80,.90,1.06),vec3(.10,.30,.98),smoothstep(.0,.78,ep+.16*N.y));
  teinte=mix(teinte,vec3(.06,.80,.64),.62*smoothstep(.0,.85,-N.y*.75+N.x*.5));
  c*=mix(vec3(1.),teinte,.92);
  vec3 iris=.5+.5*cos(6.2831*(vec3(.02,.33,.62)+ep*.9+N.y*.25+uT*.03));
  c=mix(c,iris*vec3(.75,.95,1.15),fres*.5);
  vec3 R=reflect(-V,N);
  c+=studio(R)*(.16+.75*fres);
  float spec=pow(max(dot(R,normalize(vec3(-.45,.75,.6))),0.),70.);
  c+=spec*1.1;
  float noir=smoothstep(.50,.88,uPlonge);
  c=mix(c,c*vec3(.07,.24,.98),smoothstep(.30,.60,uPlonge));
  c=mix(c,uNuit,noir);
  sortie=vec4(c,1.);
}`;

function cubeSphere(gl: any, seg: number) {
  const pos: number[] = [], idx: number[] = [];
  const faces: [number, number, number, number, number][] = [[0, 1, 2, 1, 1], [0, 1, 2, -1, -1], [2, 1, 0, 1, -1], [2, 1, 0, -1, 1], [0, 2, 1, 1, -1], [0, 2, 1, -1, 1]];
  for (const [u, v, w, s, sens] of faces) {
    const base = pos.length / 3;
    for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
      const p = [0, 0, 0];
      // tangente : répartition régulière sur la sphère
      p[u] = Math.tan(((i / seg) * 2 - 1) * Math.PI / 4) * sens;
      p[v] = Math.tan(((j / seg) * 2 - 1) * Math.PI / 4);
      p[w] = s;
      const l = Math.hypot(p[0], p[1], p[2]);
      pos.push(p[0] / l, p[1] / l, p[2] / l);
    }
    for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  return new Geometry(gl, { position: { size: 3, data: new Float32Array(pos) }, index: { data: new Uint16Array(idx) } });
}

export interface Pierre { plonge(p: number): void; detruire(): void; forme(i?: number): void }

export function creerPierre(canvas: HTMLCanvasElement, zone: HTMLElement, titre: HTMLElement): Pierre | null {
  const q = niveau();
  if (!q) return null;
  const renderer = new Renderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: false, dpr: 1, powerPreference: "high-performance" });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const camera = new Camera(gl, { fov: 32, near: 0.1, far: 60 });
  camera.position.set(0, 0, 8);
  const scene = new Transform();

  const encre = document.createElement("canvas");
  const tTitre = new Texture(gl, { image: encre, generateMipmaps: false, premultiplyAlpha: false });
  const rtScene = new RenderTarget(gl, { width: 2, height: 2, depth: false });
  const rtDos = new RenderTarget(gl, { width: 2, height: 2 });

  const fond = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, {
      vertex: PLEIN, fragment: FOND, depthTest: false, depthWrite: false,
      uniforms: { tTitre: { value: tTitre }, uRes: { value: [1, 1] }, uT: { value: 0 }, uFond: { value: [0.953, 0.961, 0.98] } },
    }),
  });
  const uniforms = {
    uP: { value: FORMES[0] }, uBruit: { value: 0 }, uT: { value: 0 },
    tScene: { value: rtScene.texture }, tDos: { value: rtDos.texture }, uRes: { value: [1, 1] },
    uPlonge: { value: 0 }, uForce: { value: 0.34 }, uNuit: { value: [5 / 255, 10 / 255, 34 / 255] },
  };
  const geometry = cubeSphere(gl, q === 2 ? 72 : 44);
  const pDos = new Program(gl, { vertex: SOMMETS, fragment: DOS, uniforms, cullFace: gl.FRONT });
  const pVerre = new Program(gl, { vertex: SOMMETS, fragment: VERRE.replace("NECH", q === 2 ? "9" : "4"), uniforms, cullFace: gl.BACK });
  const mesh = new Mesh(gl, { geometry, program: pVerre });
  mesh.setParent(scene);

  let L = 1, H = 1, monde = { l: 1, h: 1 };
  const taille = () => {
    L = zone.clientWidth; H = zone.clientHeight;
    renderer.dpr = cadence.borne(L * H);
    renderer.setSize(L, H);
    camera.perspective({ aspect: L / H });
    monde.h = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    monde.l = monde.h * (L / H);
    const l = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    rtScene.setSize(Math.round(l * 0.8), Math.round(h * 0.8));
    rtDos.setSize(Math.round(l * 0.5), Math.round(h * 0.5));
    uniforms.uRes.value = [l, h];
    (fond.program.uniforms.uRes.value as number[]) = [L, H];
    ecrire();
  };
  const cadence = new Cadence(() => taille(), 2, 2.2e6);

  /* Le titre, redessiné au même endroit que le vrai texte HTML */
  const ecrire = () => {
    const s = Math.min(1.5, window.devicePixelRatio || 1);
    encre.width = Math.max(2, Math.round(L * s)); encre.height = Math.max(2, Math.round(H * s));
    const c = encre.getContext("2d")!;
    c.scale(s, s);
    const z = zone.getBoundingClientRect();
    titre.querySelectorAll<HTMLElement>("[data-ligne]").forEach((el) => {
      const st = getComputedStyle(el), f = parseFloat(st.fontSize);
      c.font = `590 ${f}px "Irkeedia Display"`;
      (c as any).letterSpacing = st.letterSpacing === "normal" ? "0px" : st.letterSpacing;
      c.textBaseline = "alphabetic";
      const r = el.getBoundingClientRect(), m = c.measureText("Hg");
      const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      c.fillStyle = "#000";
      c.fillText(el.textContent ?? "", r.left - z.left, r.top - z.top + (r.height - asc - desc) / 2 + asc);
    });
    tTitre.needsUpdate = true;
  };

  const x = new Ressort(0.62, 0.62, 26, 7.5), y = new Ressort(0.04, 0.04, 26, 7.5);
  const p = new Ressort(FORMES[0], FORMES[0], 90, 9), bruit = new Ressort(0, 0, 60, 6), ech = new Ressort(0.2, 1, 40, 8);
  let iForme = 0, prochaine = 0, plonge = 0, rx = 0.35, ry = 0.5, pointeur = -10, doigt = false;

  const forme = (i?: number) => {
    iForme = i ?? (iForme + 1) % FORMES.length;
    p.but = FORMES[iForme];
    bruit.v += 1.5;
  };
  const viser = (e: PointerEvent) => {
    if (e.pointerType === "touch" && !doigt) return;
    const r = zone.getBoundingClientRect();
    if (e.clientY > r.bottom || plonge > 0.15) return;
    x.but = ((e.clientX - r.left) / r.width) * 2 - 1;
    y.but = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointeur = performance.now() / 1000;
  };
  const clic = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    if (plonge < 0.15) { forme(); prochaine = performance.now() / 1000 + 6; ech.v += 1.6; }
  };
  window.addEventListener("pointermove", viser, { passive: true });
  zone.addEventListener("pointerdown", clic);

  const stop = boucle(zone, (t, dt) => {
    cadence.image(dt);
    if ((!prochaine || t > prochaine) && plonge < 0.04) { if (prochaine) forme(); prochaine = t + 4.6; }
    const mobile = L < 760;
    if (t - pointeur > 2.6) {
      x.but = mobile ? 0.28 + Math.sin(t * 0.5) * 0.28 : 0.56 + Math.sin(t * 0.42) * 0.1;
      y.but = mobile ? 0.34 + Math.sin(t * 0.63) * 0.1 : 0.06 + Math.sin(t * 0.63) * 0.12;
    }
    const pl = plonge;
    if (pl > 0.02) { x.but *= 1 - lisse(0, 0.4, pl); y.but *= 1 - lisse(0, 0.4, pl); }
    x.pas(dt); y.pas(dt); p.pas(dt); ech.pas(dt);
    const vit = Math.hypot(x.v, y.v);
    bruit.but = 0.035 + borne(vit * 0.05, 0, 0.12);
    bruit.pas(dt);
    uniforms.uP.value = Math.max(0.6, p.x);
    uniforms.uBruit.value = borne(bruit.x, -0.2, 0.2) * lisse(0.6, 1.6, p.x + 0.35);
    uniforms.uT.value = t;
    fond.program.uniforms.uT.value = t;
    rx += dt * (0.16 + y.v * 0.9); ry += dt * (0.34 + x.v * 1.1);
    const base = (mobile ? 0.27 : 0.3) * Math.min(monde.l * 0.62, monde.h);
    /* En plongeant, la pierre grandit jusqu'à couvrir l'écran, sans jamais dépasser la caméra */
    const couvre = Math.min(6, Math.hypot(monde.l, monde.h) * 0.62);
    const s = base * ech.x + (couvre - base) * Math.pow(lisse(0.02, 0.62, pl), 1.6);
    if (pl > 0.06) { p.but = 2.1; bruit.but = 0.05; }
    else if (p.but === 2.1 && iForme !== 1) p.but = FORMES[iForme];
    mesh.scale.set(s);
    mesh.position.set((x.x * monde.l) / 2 * 0.98, (y.x * monde.h) / 2, -Math.pow(pl, 2) * 0.2);
    mesh.rotation.set(rx, ry, Math.PI / 4 * 0.2);
    uniforms.uPlonge.value = pl;
    uniforms.uForce.value = 0.3 + pl * 0.5;

    renderer.render({ scene: fond, target: rtScene });
    mesh.program = pDos;
    renderer.render({ scene, camera, target: rtDos });
    mesh.program = pVerre;
    renderer.render({ scene, camera });
    if (pl > 0.6) canvas.style.backgroundColor = `rgba(5,10,34,${lisse(0.6, 0.86, pl)})`;
    else canvas.style.backgroundColor = "";
  }, "0px");

  const ro = new ResizeObserver(taille);
  ro.observe(zone);
  document.fonts.load('590 80px "Irkeedia Display"').then(() => { taille(); });
  taille();
  if (tactile()) {
    zone.addEventListener("touchstart", () => (doigt = true), { passive: true });
    zone.addEventListener("touchend", () => (doigt = false), { passive: true });
  }
  void Vec3;
  return {
    plonge(v) { plonge = borne(v); },
    forme,
    detruire() {
      stop(); ro.disconnect();
      window.removeEventListener("pointermove", viser); zone.removeEventListener("pointerdown", clic);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
