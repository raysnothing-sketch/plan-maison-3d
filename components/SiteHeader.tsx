export default function SiteHeader() {
  return (
    <header className="site-header">
      <a className="brand" href="#top" aria-label="Élévation, retour en haut">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M3 9.5 12 3l9 6.5V21H3z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M9 21v-6h6v6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
        ÉLÉVATION
      </a>

      <nav className="site-nav" aria-label="Navigation principale">
        <a href="#parcours">Le parcours</a>
        <a href="#atelier">L'atelier</a>
        <a href="#methode">La méthode</a>
      </nav>

      <a className="header-cta" href="#atelier">
        Créer mon plan
        <span aria-hidden="true">→</span>
      </a>
    </header>
  );
}
