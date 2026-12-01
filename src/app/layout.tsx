import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

const displayFont = Space_Grotesk({ subsets: ["latin"], variable: "--font-exatas-display" });
const textFont = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-exatas-sans" });
const monoFont = JetBrains_Mono({ subsets: ["latin"], variable: "--font-exatas-mono", preload: false });

export const metadata: Metadata = {
  title: "ExatasLab · Geometria Descritiva, Cálculo I & Física Teórica I (UERJ)",
  description:
    "Plataforma interativa de Exatas para Engenharia na UERJ: Geometria Descritiva (3D + Épura + Lista de Pontos), Cálculo I (Stewart §§1.1–1.2, Limites, Derivadas, Integrais) e Física Teórica I (Cinemática, Derivação, Vetores 2D e Listas P1/P2).",
  manifest: "/manifest.json",
  icons: {
    icon: { url: "/brand/exataslab-favicon.png", sizes: "32x32", type: "image/png" },
    apple: { url: "/brand/exataslab-icon-192.png", sizes: "192x192", type: "image/png" },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ExatasLab UERJ",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0B1220",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`dark ${displayFont.variable} ${textFont.variable} ${monoFont.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-paper-100 text-ink-900 dark:bg-blueprint-950 dark:text-slate-100 selection:bg-ph/20 selection:text-ph dark:selection:bg-sky-400/25 dark:selection:text-white">
        {children}
      </body>
    </html>
  );
}
