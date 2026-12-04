import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { reduit, tactile } from "./qualite";

gsap.registerPlugin(ScrollTrigger);
export let lenis: Lenis | null = null;

/* Pour se mesurer, ScrollTrigger remonte la page tout en haut puis la replace. Sur iPhone, si ça
   tombe pendant que la page glisse encore sous le doigt, Safari reste affiché en haut, et repart
   d'en bas au geste suivant. Donc : on ne recalcule que page immobile et doigt levé. */
let dernier = 0, doigt = false, attente = 0;
addEventListener("scroll", () => (dernier = performance.now()), { passive: true });
addEventListener("touchstart", () => (doigt = true), { passive: true });
addEventListener("touchend", () => { doigt = false; dernier = performance.now(); }, { passive: true });
addEventListener("touchcancel", () => (doigt = false), { passive: true });
export function rafraichir() {
  clearTimeout(attente);
  const essai = () => {
    if (doigt || performance.now() - dernier < 350) attente = window.setTimeout(essai, 150);
    else ScrollTrigger.refresh();
  };
  attente = window.setTimeout(essai, 60);
}

export function demarrerDefilement() {
  if (!reduit() && !tactile()) {
    lenis = new Lenis({ lerp: 0.1, anchors: { offset: 0 }, prevent: (n) => !!n.closest("dialog, [data-libre]") });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis?.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  /* « load » et « DOMContentLoaded » déclenchaient un recalcul forcé, même en plein défilement :
     c'est lui qui renvoyait la page en haut sur iPhone. On les remplace par le recalcul prudent. */
  ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: "visibilitychange,resize" });
  document.fonts?.ready.then(rafraichir);
  if (document.readyState === "complete") rafraichir();
  else addEventListener("load", rafraichir, { once: true });
  return { gsap, ScrollTrigger };
}
export { gsap, ScrollTrigger };
