/** Mouvements communs à toutes les pages : défilement fluide, apparitions, titres en plis. */
import { demarrerDefilement, gsap, ScrollTrigger } from "./defilement";
import { SplitText } from "gsap/SplitText";
import { reduit } from "./qualite";
gsap.registerPlugin(SplitText);
demarrerDefilement();
if (!reduit()) {
  document.fonts.ready.then(() => {
    document.querySelectorAll<HTMLElement>("[data-plis]").forEach((el) => {
      SplitText.create(el, {
        type: "lines,words", mask: "lines", autoSplit: true,
        onSplit: (s) => gsap.from(s.words, { yPercent: 115, rotate: 5, duration: 1.25, ease: "expo.out", stagger: 0.035, scrollTrigger: { trigger: el, start: "top 84%", once: true } }),
      });
    });
    document.querySelectorAll<HTMLElement>("[data-leve]").forEach((el) => {
      gsap.from(el, { y: 46, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });
    ScrollTrigger.refresh();
  });
}
