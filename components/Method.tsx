const CARDS = [
  {
    n: "01",
    title: "Le plan est la source.",
    body: "Les pièces sont calculées à partir du programme. Les murs partagés sont dédupliqués, les ouvertures positionnées sur les façades. Rien n'est une image : tout reste éditable.",
  },
  {
    n: "02",
    title: "Le volume en dérive.",
    body: "Chaque segment de mur devient une boîte extrudée, étage après étage. La même valeur de progression pilote la hauteur, l'apparition des baies, les volumes et la caméra.",
  },
  {
    n: "03",
    title: "Le scroll raconte.",
    body: "ScrollTrigger normalise 380 vh en 0→1. Un ref traverse React, la scène lit la valeur à chaque frame : aucun re-render pendant l'animation.",
  },
];

const CHIPS = [
  "Next.js 16",
  "React 19",
  "React Three Fiber",
  "GSAP ScrollTrigger",
  "TypeScript",
  "100 % procédural",
];

export default function Method() {
  return (
    <section className="method" id="methode" aria-labelledby="methode-title">
      <div className="section-head">
        <p className="eyebrow">La méthode</p>
        <h2 id="methode-title">
          Un seul modèle.
          <br />
          <em>Cinq lectures.</em>
        </h2>
        <p className="section-lede">
          Le plan 2D et la maquette 3D ne sont pas deux livrables : c'est le
          même objet, lu à deux niveaux. Le scroll ne fait que changer de point
          de vue.
        </p>
      </div>

      <div className="method-grid">
        {CARDS.map((card) => (
          <article className="method-card" key={card.n}>
            <span className="method-n">{card.n}</span>
            <h3>{card.title}</h3>
            <p>{card.body}</p>
          </article>
        ))}
      </div>

      <ul className="stack-chips" aria-label="Technologies utilisées">
        {CHIPS.map((chip) => (
          <li className="chip" key={chip}>
            {chip}
          </li>
        ))}
      </ul>
    </section>
  );
}
