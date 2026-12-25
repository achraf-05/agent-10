import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";

// Titres : Bricolage Grotesque. Texte courant : Instrument Sans.
const display = Bricolage_Grotesque({
  variable: "--nf-display",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

const body = Instrument_Sans({
  variable: "--nf-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Agent 10",
  description: "Copilote personnel : recherche de CDI et lancement d'un produit sur 10 mois.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`dark ${display.variable} ${body.variable} h-full antialiased`}>
      <body className="bg-night text-fg flex min-h-full flex-col">{children}</body>
    </html>
  );
}
