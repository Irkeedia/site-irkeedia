/**
 * La télécommande de démonstration (/orion/telecommande) est la vraie application du robot, branchée sur public/orion/demo.js.
 * Après un changement de l'application : node scripts/telecommande.mjs [chemin de app.html]
 */
import { readFileSync, writeFileSync } from "node:fs";
let s = readFileSync(process.argv[2] ?? "../orion-cerveau/orion/web/app.html", "utf8");
const change = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw Error(`« ${a.slice(0, 50)} » trouvé ${n} fois : l'application a changé, adapter ce script`); s = s.replace(a, () => b); };
change('<link rel="manifest" href="/app/manifest.webmanifest">\n', "");
change('<link rel="apple-touch-icon" href="/app/icone.png">', '<link rel="icon" href="/favicon.png">\n<link rel="canonical" href="https://www.irkeedia.com/projets/orion">\n<meta name="robots" content="noindex">');
change("<title>Orion</title>", '<title>La télécommande d\'Orion | Irkeedia Labs</title>\n<meta name="description" content="La télécommande du robot Orion, à essayer avec un robot simulé.">');
change("</style>\n</head>", `
.demo{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:0 2px 14px;padding:12px 14px 12px 16px;border-radius:22px;background:rgba(122,107,255,.14);border:1px solid rgba(150,140,255,.28);font-size:14px}
.demo p{margin:0;flex:1 1 220px;color:#cfd4f2} .demo b{color:#fff;font-weight:650}
.demo a{flex:none;min-height:44px;display:inline-flex;align-items:center;padding:0 18px;border-radius:999px;background:#fff;color:#0a0d1c;font-weight:650;text-decoration:none;transition:transform .15s} .demo a:active{transform:scale(.95)}
.demo small{display:block;color:var(--doux);margin-top:2px} .dedans .demo a{display:none}
#yeux-direct{display:flex;justify-content:center;gap:14px;padding:4px 12px 16px} #yeux-direct canvas{display:block;width:min(40%,190px);aspect-ratio:1/1;border-radius:50%;background:#000;box-shadow:0 0 0 5px #0d1120,0 0 44px rgba(110,90,255,.28);transition:opacity .4s,filter .4s}
#yeux-direct:not([data-style=singularite]) canvas{filter:grayscale(1);opacity:.25}
#yeux-direct[hidden]{display:none}
@media (min-width:900px){.grille{display:block;columns:2;column-gap:14px}.carte{break-inside:avoid;margin:0 0 14px}}
.retour{margin-left:auto;color:var(--doux);font-size:14px;text-decoration:none;padding:12px 4px} .dedans .retour,.dedans .pilules{display:none}
.dedans #stop{left:50px;width:62px;height:62px;font-size:14px}
</style>
<script>if (self !== top) document.documentElement.classList.add("dedans");</script>
</head>`);
change('<div><h1>Orion</h1><div class="sous" id="sous">Connexion…</div></div>\n</header>', `<div><h1>Orion</h1><div class="sous" id="sous">Connexion…</div></div>
  <a class="retour" href="/projets/orion">Retour au projet</a>
</header>
<div class="demo"><p><b>Démonstration.</b> Le robot et la pièce sont simulés ; l'application est la vraie.</p><a href="http://orion.local:5000/app" rel="noopener" title="Fonctionne seulement sur le même Wi-Fi que le robot">Ouvrir le vrai Orion</a></div>`);
change('    <div class="styles" id="styles">', '    <div id="yeux-direct" data-style="singularite"><canvas id="oeil-g" aria-label="Œil gauche d\'Orion"></canvas><canvas id="oeil-d" aria-label="Œil droit d\'Orion"></canvas></div>\n    <div class="styles" id="styles">');
change("<span>Micro<small>Orion écoute la pièce</small></span>", "<span>Micro<small>Factice ici : rien n'est écouté</small></span>");
change('<script>\nconst $ =', '<script type="module" src="/orion/demo.js"></script>\n<script type="module">\nconst $ =');
writeFileSync("public/orion/telecommande.html", s);
console.log("✓ public/orion/telecommande.html");
