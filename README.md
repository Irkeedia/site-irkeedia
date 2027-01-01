# Irkeedia Labs : le site

Vitrine de www.irkeedia.com. Site statique (Astro), sans cookie ni traceur.

## Lancer

```bash
npm install
npm run dev      # http://localhost:3040
npm run build    # dist/
npm run check    # types
```

## Où sont les choses

| Quoi | Où |
| --- | --- |
| Textes et données des projets | `src/data/projets/<slug>.json` |
| Ordre d'affichage et projets phares | `src/data/ordre.json` |
| Réglage des couvertures | `src/data/couvertures.json` |
| Images (captures, couvertures, partage) | `public/images/<slug>/` |
| Pages | `src/pages/` |
| Sections de l'accueil | `src/components/` (Heros, Manifeste, Bobine, Atlas, Atelier, Contact) |
| WebGL | `src/lib/pierre.ts` (la pierre), `bobine.ts` (le tambour), `atlas.ts` (l'atlas) |
| Adaptation à la machine | `src/lib/qualite.ts` |

## Ajouter un projet

1. Fiche `.refonte/fiches/<slug>.json` et captures `.refonte/captures/<slug>/NN-nom.png` (dossier local, non versionné ; format dans un fichier existant de `src/data/projets`).
2. `node scripts/importer.mjs <slug>` : données et images web.
3. Ajouter le slug dans `src/data/ordre.json`.
4. `NODE_PATH=<dossier avec playwright> node scripts/couvertures.cjs <slug>` : couverture et image de partage.

## La télécommande d'Orion

`/orion/telecommande` est la vraie application du robot, branchée sur un robot simulé (`public/orion/demo.js`) : aucune demande ne quitte la page. Après un changement de l'application : `node scripts/telecommande.mjs`. Les yeux (`public/orion/yeux.js`, tables `trou.gz`) sont le portage du programme de la carte. Section de la page projet : `src/components/Orion.astro`.

## Les idées de mise en scène

- **La pierre** : le saphir du logo, en verre. Une seule sphère sculptée par une superquadrique : diamant, goutte, galet ou étoile selon un exposant. Elle réfracte le titre (copie dessinée dans une texture). Au défilement, on entre dedans : c'est le passage du jour à la nuit.
- **La bobine** : les projets phares sur un tambour courbe.
- **L'atlas** : tous les projets en 3D (sphère, vague, spirale), à prendre en main.
- **Le carrousel** des pages projet : ressort, élan, perspective, loupe.
- **Passages de page** : transitions natives du navigateur, la vignette devient la couverture.

## Sur toutes les machines

`qualite.ts` classe la machine (0 sans WebGL, 1 sobre, 2 complet). Les scènes ne tournent que si elles sont visibles, et leur résolution baisse seule si les images traînent. Avec « mouvement réduit », sans WebGL ou en économie de données, tout reste lisible en HTML simple. `?sobre` dans l'adresse force ce mode.

Police : Google Sans Flex (SIL OFL 1.1, `public/fonts/`), réduite aux axes graisse, largeur et rondeur.
