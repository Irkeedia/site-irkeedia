/**
 * Couvertures (1600×1000) et images de partage (1200×630) composées à partir des captures.
 * Usage : NODE_PATH=<dossier contenant playwright> node scripts/couvertures.cjs [slug…]
 * Réglages par projet : src/data/couvertures.json → { slug: { type: "plein"|"fenetre"|"telephones", images: ["01-accueil", …], cadrage: "50% 30%" } }
 */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const sharp = require(path.resolve("node_modules/sharp"));
const reg = JSON.parse(fs.readFileSync("src/data/couvertures.json", "utf8"));
const seuls = process.argv.slice(2);
const b64 = (f) => `data:image/webp;base64,${fs.readFileSync(f).toString("base64")}`;
const police = `data:font/woff2;base64,${fs.readFileSync("public/fonts/irkeedia-display.woff2").toString("base64")}`;
const ombre = "0 60px 120px -30px rgba(2,5,24,.75), 0 18px 40px -12px rgba(2,5,24,.5)";
const tel = (src, css) => `<div style="position:absolute;aspect-ratio:402/874;border-radius:64px;overflow:hidden;box-shadow:0 0 0 9px #06080f,0 0 0 11px rgba(255,255,255,.28),${ombre};${css}"><img src="${src}" style="width:100%;height:100%;object-fit:cover"></div>`;
const fen = (src, css, pos) => `<div style="position:absolute;border-radius:30px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.22),${ombre};${css}"><img src="${src}" style="width:100%;height:100%;object-fit:cover;object-position:${pos}"></div>`;

(async () => {
  const b = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  for (const f of fs.readdirSync("src/data/projets")) {
    const d = JSON.parse(fs.readFileSync(`src/data/projets/${f}`, "utf8"));
    if (d.bouchon || (seuls.length && !seuls.includes(d.slug)) || !d.captures.length) continue;
    const r = reg[d.slug] ?? {}, dir = `public/images/${d.slug}`;
    const trouve = (n) => d.captures.find((c) => c.src.includes(`/${n}`));
    const tels = d.captures.filter((c) => c.format === "telephone"), ords = d.captures.filter((c) => c.format !== "telephone");
    const type = r.type ?? (d.categorie === "jeu" && ords.length ? "plein" : ords.length ? "fenetre" : "telephones");
    const choix = (r.images ?? []).map(trouve).filter(Boolean);
    const im = (c) => b64(path.join("public", c.src));
    const [c1, c2 = c1] = d.couleurs, pos = r.cadrage ?? "50% 0%";
    const fond = `background:radial-gradient(70% 80% at 12% 8%, color-mix(in oklab, ${c1} 92%, white), transparent 70%),radial-gradient(80% 90% at 95% 100%, color-mix(in oklab, ${c2} 88%, black 4%), transparent 72%),color-mix(in oklab, color-mix(in oklab, ${c1} 60%, ${c2}) 62%, #070b24)`;
    let corps = "";
    if (type === "plein") { const c = choix[0] ?? ords[0] ?? tels[0]; corps = `<img src="${im(c)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${pos}">`; }
    else if (type === "fenetre") {
      const o = choix.find((c) => c.format !== "telephone") ?? ords[0], t = choix.find((c) => c.format === "telephone") ?? (choix.length ? null : tels[0]);
      corps = fen(im(o), t ? "left:90px;top:130px;width:1240px;height:775px;transform:rotate(-1.6deg)" : "left:150px;top:125px;width:1300px;height:812px;", pos) + (t ? tel(im(t), "right:100px;bottom:-70px;width:350px;transform:rotate(3.5deg)") : "");
    } else {
      const l = (choix.length ? choix : tels).slice(0, 3);
      const g = l.length === 3 ? ["left:215px;top:170px;width:375px;transform:rotate(-8deg)", "left:1010px;top:170px;width:375px;transform:rotate(8deg)", "left:582px;top:75px;width:436px"] : l.length === 2 ? ["left:360px;top:120px;width:410px;transform:rotate(-6deg)", "left:830px;top:160px;width:410px;transform:rotate(6deg)"] : ["left:582px;top:75px;width:436px"];
      const ordre = l.length === 3 ? [l[0], l[2], l[1]] : l;
      corps = ordre.map((c, i) => tel(im(c), g[i])).join("");
    }
    const html = (w, h, extra = "") => `<style>@font-face{font-family:D;src:url(${police})}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;${fond}}img{display:block}</style>${extra || corps}`;
    await p.setViewportSize({ width: 1600, height: 1000 });
    await p.setContent(html(1600, 1000)); await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    const png = await p.screenshot();
    await sharp(png).webp({ quality: 84, effort: 5 }).toFile(`${dir}/couverture.webp`);
    await sharp(png).resize(800).webp({ quality: 80, effort: 5 }).toFile(`${dir}/couverture-p.webp`);
    await p.setViewportSize({ width: 1200, height: 630 });
    await p.setContent(html(1200, 630, `<img src="data:image/png;base64,${png.toString("base64")}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,8,28,0) 34%,rgba(4,8,28,.88))"></div><div style="position:absolute;left:56px;right:56px;bottom:46px;color:#fff;font-family:D"><div style="font-size:${d.nom.length > 18 ? 74 : 96}px;letter-spacing:-.045em;line-height:1">${d.nom}</div><div style="font-size:30px;margin-top:14px;opacity:.9;letter-spacing:-.01em">Irkeedia Labs</div></div>`));
    await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
    await sharp(await p.screenshot()).jpeg({ quality: 82, mozjpeg: true }).toFile(`${dir}/og.jpg`);
    console.log("✓", d.slug, type);
  }
  await b.close();
})();
