import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ExatasLab · Geometria Descritiva, Cálculo I & Física Teórica I (UERJ)",
  description:
    "Plataforma interativa de Exatas para Engenharia na UERJ: Geometria Descritiva (3D + Épura + Lista de Pontos), Cálculo I (Stewart §§1.1–1.2, Limites, Derivadas, Integrais) e Física Teórica I (Cinemática, Derivação, Vetores 2D e Listas P1/P2).",
  manifest: "/manifest.json",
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF8F3" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1220" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=JetBrains+Mono:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-paper-100 text-ink-900 dark:bg-blueprint-950 dark:text-slate-100 selection:bg-ph/20 selection:text-ph">
        {children}
      </body>
    </html>
  );
}
