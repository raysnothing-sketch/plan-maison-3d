# Élévation

Atelier de conception de maisons 3D : on décrit un programme, on valide le plan, on génère les deux niveaux, puis la villa prend du volume — le tout dans un parcours guidé en 5 étapes et un scrollytelling où le plan 2D se transforme en maison 3D au fil du défilement.

## Aperçu

- **Hero scrubbé** : le plan du rez-de-chaussée s'extrude, les murs montent, la verrière apparaît, la villa pivote — piloté par le scroll avec GSAP ScrollTrigger.
- **Studio en 5 étapes** : Décrire → Valider → Générer le plan → Générer la maison → Livrer, avec onglets RDC / Étage et export JSON.
- **Un seul modèle de données** : le brief, les deux plans et le volume 3D sont dérivés de `lib/house.ts`. Modifier une cote recalcule tout.
- **100 % procédural** : aucune texture ni HDRI externe. Lumières, matières et volumes sont générés en code.

## Le plan de référence

Villa R+1 d'environ 300 m² sur une base de 15,2 × 11 m.

**Rez-de-chaussée** — garage 2 places, foyer avec escalier, séjour double hauteur, cuisine / salle à manger, buanderie, cellier, terrasse couverte.

**Étage** — suite parentale, 3 chambres (la 4ᵉ devient bureau si le programme passe à 3 chambres), salles d'eau, dressings, terrasse extérieure. Deux volumes : un porte-à-faux navy à l'ouest, un volume crème avec balcon à l'est, reliés par une verrière centrale.

## Stack

| Outil | Version |
| --- | --- |
| Next.js | 16.4.6 |
| React | 19.3.1 |
| React Three Fiber | 9.8.2 |
| drei | 10.7.9 |
| three.js | 0.187.0 |
| GSAP / ScrollTrigger | 3.15.1 |
| TypeScript | 5.9 |

## Démo

Le site est déployé sur GitHub Pages : **https://raysnothing-sketch.github.io/plan-maison-3d/**

Le build statique est généré par GitHub Actions (`.github/workflows/deploy-pages.yml`) à chaque push sur `main`.

## Démarrer

```bash
npm install
npm run dev        # http://localhost:3000
```

Autres scripts :

```bash
npm run build      # build de production
npm start          # serveur de production
npm run typecheck  # vérification TypeScript
```

## Structure

```
app/
  layout.tsx        métadonnées et polices
  page.tsx          assemblage de la page
  globals.css       design system + variables de matières (--mat-*)
  icon.svg          favicon
components/
  HeroScrub.tsx     scrollytelling plan 2D → villa 3D
  HouseCanvas.tsx   scène R3F, caméra, volumes, matières
  PlanBoard.tsx     plan SVG RDC / étage
  Studio.tsx        assistant en 5 étapes
  Method.tsx        section méthode
  SiteHeader.tsx    en-tête
  SiteFooter.tsx    pied de page
lib/
  house.ts          moteur de plan, types, validation, métriques
  format.ts         formatage numérique déterministe (anti-hydratation)
```

## Notes techniques

- **Matières** : les couleurs de la scène 3D sont lues depuis des custom properties CSS (`--mat-*`), ce qui garde une seule source de vérité entre l'UI et la 3D.
- **Performance** : boucle de rendu R3F « idle-aware » (elle s'arrête quand rien ne bouge) et animation suspendue hors viewport via `IntersectionObserver`.
- **Hydratation** : tout nombre affiché passe par `fmtNumber` (`lib/format.ts`) pour un rendu identique serveur / client.
- **Accessibilité** : plans SVG annotés avec `aria-label`, navigation clavier dans le studio, contrastes vérifiés.

## Licence

Projet de démonstration — pas de licence explicite pour l'instant. Contactez l'auteur avant toute réutilisation.
