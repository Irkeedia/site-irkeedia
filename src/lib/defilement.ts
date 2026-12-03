import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { reduit, tactile } from "./qualite";

gsap.registerPlugin(ScrollTrigger);
export let lenis: Lenis | null = null;

export function demarrerDefilement() {
  if (!reduit() && !tactile()) {
    lenis = new Lenis({ lerp: 0.1, anchors: { offset: 0 }, prevent: (n) => !!n.closest("dialog, [data-libre]") });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis?.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  ScrollTrigger.config({ ignoreMobileResize: true });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  return { gsap, ScrollTrigger };
}
export { gsap, ScrollTrigger };
