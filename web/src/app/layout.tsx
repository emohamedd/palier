import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_URL ?? "http://localhost:3100"),
  title: { default: "Palier, la notice qui répond au technicien", template: "%s, Palier" },
  description: "Palier lit les notices de vos machines et affiche les phrases du constructeur, la page et le passage surligné.",
  openGraph: { images: ["/img/workshop.webp"], type: "website" },
};
export const viewport: Viewport = { themeColor: "#5f7150", width: "device-width", initialScale: 1 };

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="fr" suppressHydrationWarning><body>{children}</body></html>;
}
