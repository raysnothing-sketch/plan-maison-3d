import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Élévation — du plan 2D à la maison 3D",
    template: "%s · Élévation",
  },
  description:
    "Décrivez une maison, validez le programme, générez le plan puis le volume : un parcours en cinq étapes et un scrollytelling qui transforme le plan 2D en maquette 3D.",
  applicationName: "Élévation",
  keywords: [
    "plan de maison",
    "maison 3D",
    "scrollytelling",
    "scroll scrub",
    "React Three Fiber",
    "Next.js",
    "GSAP ScrollTrigger",
    "architecture",
  ],
  authors: [{ name: "Élévation" }],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Élévation",
    title: "Élévation — du plan 2D à la maison 3D",
    description:
      "Un parcours guidé en cinq étapes : décrivez la maison, validez le plan, générez le volume. Le scroll transforme le trait en maison.",
  },
  twitter: {
    card: "summary",
    title: "Élévation — du plan 2D à la maison 3D",
    description:
      "Plan 2D, murs, toiture : une maison se construit au fil du scroll, puis se valide en cinq étapes.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f3eee4",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <a className="skip" href="#top">
          Aller au contenu
        </a>
        {children}
      </body>
    </html>
  );
}
