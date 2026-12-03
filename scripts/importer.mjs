/**
 * Fiches + captures brutes (.refonte/) → données du site (src/data/projets) et images web (public/images).
 * Usage : node scripts/importer.mjs [slug…]
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const FICHES = ".refonte/fiches", CAP = ".refonte/captures", OUT = "public/images", DATA = "src/data/projets";
const seuls = process.argv.slice(2);
for (const f of readdirSync(FICHES).filter((f) => f.endsWith(".json"))) {
  const fiche = JSON.parse(readFileSync(join(FICHES, f), "utf8"), (_k, v) => (typeof v === "string" && !v.startsWith("http") ? v.replace(/(\p{L})'(?=\p{L})/gu, "$1’").replace(/ ([:;!?»])/g, "\u00a0$1").replace(/« /g, "«\u00a0") : v));
  const slug = fiche.slug;
  if (seuls.length && !seuls.includes(slug)) continue;
  const dir = join(OUT, slug);
  mkdirSync(dir, { recursive: true });
  const captures = [];
  for (const c of fiche.captures ?? []) {
    const src = join(CAP, slug, c.fichier);
    if (!existsSync(src)) { console.warn(`  ! ${slug}/${c.fichier} manquant`); continue; }
    const base = c.fichier.replace(/\.[a-z]+$/i, "");
    const meta = await sharp(src).metadata();
    const portrait = meta.height > meta.width * 1.2;
    const grand = Math.min(meta.width, portrait ? 1000 : 2000), petit = Math.min(meta.width, portrait ? 480 : 900);
    const s2 = join(dir, `${base}.webp`), s1 = join(dir, `${base}-p.webp`);
    if (!existsSync(s2) || statSync(s2).mtimeMs < statSync(src).mtimeMs) {
      await sharp(src).resize({ width: grand }).webp({ quality: 82, effort: 5 }).toFile(s2);
      await sharp(src).resize({ width: petit }).webp({ quality: 78, effort: 5 }).toFile(s1);
    }
    captures.push({
      src: `/images/${slug}/${base}.webp`, petit: `/images/${slug}/${base}-p.webp`,
      l: grand, h: Math.round((meta.height * grand) / meta.width), lp: petit,
      format: portrait ? "telephone" : Math.abs(meta.width / meta.height - 1) < 0.15 ? "carre" : "ordinateur",
      legende: c.legende,
    });
  }
  const { doutes, captures: _, ...propre } = fiche;
  writeFileSync(join(DATA, `${slug}.json`), JSON.stringify({ ...propre, captures }, null, 2) + "\n");
  console.log(`✓ ${slug} (${captures.length})`);
}
