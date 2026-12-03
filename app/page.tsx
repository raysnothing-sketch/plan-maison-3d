import HeroScrub from "@/components/HeroScrub";
import Method from "@/components/Method";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import Studio from "@/components/Studio";

const FLOW = [
  ["01", "Décrire", "Terrain, surface, chambres, terrasse."],
  ["02", "Valider", "Surfaces, retraits, orientation."],
  ["03", "Générer le plan", "Deux niveaux, murs, cotes, ouvertures."],
  ["04", "Générer la maison", "Deux volumes, verrière, toits plats."],
  ["05", "Livrer", "Récapitulatif et export."],
];

const STATS = [
  ["5", "étapes guidées"],
  ["0", "asset 3D externe"],
  ["2D → 3D", "une seule source"],
  ["100 %", "procédural"],
];

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main id="top">
        <HeroScrub />

        <section
          className="manifesto"
          id="parcours"
          aria-labelledby="parcours-title"
        >
          <div className="section-head">
            <p className="eyebrow">Le parcours</p>
            <h2 id="parcours-title">
              Cinq étapes.
              <br />
              <em>Aucun aller-retour.</em>
            </h2>
            <p className="section-lede">
              Le même modèle alimente chaque écran : le brief, les deux plans,
              le volume et la validation. Modifiez une cote, tout se recalcule.
            </p>
          </div>

          <ol className="flow">
            {FLOW.map(([n, title, text]) => (
              <li key={n} className="flow-step">
                <span>{n}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>

          <div className="stats-row">
            {STATS.map(([value, label]) => (
              <div key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>

        <Studio />

        <Method />
      </main>

      <SiteFooter />
    </>
  );
}
