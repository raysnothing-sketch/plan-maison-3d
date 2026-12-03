export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <p className="footer-brand">Élévation</p>
          <p className="footer-tag">
            Du trait au volume, en cinq étapes.
          </p>
        </div>
        <p className="footer-note">
          Démonstration conceptuelle. Les plans et volumes sont générés à
          partir d'un modèle paramétrique simplifié et ne constituent pas un
          dossier de permis de construire.
        </p>
      </div>

      <div className="footer-bottom">
        <span>Atelier de plans 3D · 2026</span>
        <nav aria-label="Liens de pied de page">
          <a href="#parcours">Parcours</a>
          <a href="#atelier">Atelier</a>
          <a href="#top">Haut de page ↑</a>
        </nav>
      </div>
    </footer>
  );
}
