# Conformité — irkeedia.com (18/12/2026)

## Corrigé
- Mentions légales complètes (identité, adresse, SIREN/SIRET/RCS/APE, TVA 293 B, marque INPI, directeur de publication, hébergeur Vercel vérifié sur vercel.com/legal).
- Nouvelle page `/confidentialite` (0 traceur, pas de formulaire, journaux Vercel, contact par Gmail, durées, droits, CNIL) + lien dans le pied de page.
- Formulation sur les projets de tiers rendue factuelle : « présentés à titre de référence », retrait sur demande (plus d'allégation d'accord).
- En-têtes : HSTS (includeSubDomains, preload), Permissions-Policy étendue, CSP en mode Report-Only (non testée en blocage, `unsafe-inline` nécessaire pour les scripts Astro).

## Décisions
- Captures MyCare4AI conservées : l'app était en mode « Données d'exemple » (bandeau visible sur les captures 01 et 02, mode démo présent dans le code de l'app, mêmes valeurs sur toutes les captures). Aucune donnée de santé réelle identifiée. À reconfirmer par Mathieu.

## Reste à faire
- Obtenir et archiver l'accord écrit (e-mail) des clients cités : Harri (ReflexoHarri), Audrey (Parenthèse Répit), Céline (Sourire de Jojo), André Jacques (Le Seuil), Céleste Fard. [Mathieu]
- Vercel ne publie pas de numéro de téléphone : mention de l'e-mail de contact à la place.
- Origine/licence des visuels de couverture à documenter (certains générés par IA ?). [Mathieu]
- `npm audit` : 4 modérées (astro → svgo, build uniquement), correctif non disponible sans changement majeur.
- Passer la CSP de Report-Only à enforcement après test.
- Juriste : régime d'une personne physique éditrice à titre pro (adresse affichée, OK).

## Retour arrière
`git checkout avant-conformite-2026-12` (tag sur feb8ed2).
