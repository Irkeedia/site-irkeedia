import ordre from "../data/ordre.json";

export interface Capture { src: string; petit: string; l: number; h: number; lp: number; format: "ordinateur" | "telephone" | "carre"; legende: string }
export interface Projet {
  slug: string; nom: string; categorie: Categorie; accroche: string; resume: string;
  concept: string[]; histoire: string[]; points: { titre: string; texte: string }[];
  chiffres: { valeur: string; libelle: string }[]; technique: string[]; etapes: { date: string; texte: string }[];
  annee: string; statut: string; lien: string | null; prive: boolean; couleurs: string[]; captures: Capture[];
}
export type Categorie = "app" | "jeu" | "site" | "ia" | "outil" | "robot";
export const CATEGORIES: Record<Categorie, string> = { app: "Applications", jeu: "Jeux", site: "Sites", ia: "IA", outil: "Outils", robot: "Robotique" };
export const CATEGORIE: Record<Categorie, string> = { app: "Application", jeu: "Jeu", site: "Site", ia: "Intelligence artificielle", outil: "Outil", robot: "Robotique" };

const fichiers = import.meta.glob<Projet>("../data/projets/*.json", { eager: true, import: "default" });
const tous = Object.values(fichiers);
const rang = new Map(ordre.ordre.map((s, i) => [s, i]));
export const projets = tous.sort((a, b) => (rang.get(a.slug) ?? 99) - (rang.get(b.slug) ?? 99));
export const vedettes = ordre.vedettes.map((s) => tous.find((p) => p.slug === s)).filter((p): p is Projet => !!p);
export const couverture = (p: Projet, petit = false) => `/images/${p.slug}/couverture${petit ? "-p" : ""}.webp`;
export const url = (p: Projet) => `/projets/${p.slug}`;
export const nombre = (n: number) => n.toString();
/** Couleur lisible : assombrit ou éclaircit une teinte pour un usage en fond de nuit. */
export const domaine = (lien: string) => new URL(lien).hostname.replace(/^www\./, "");
