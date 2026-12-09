import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Llenalo · Comparador de Precios de Nafta y Combustibles en Argentina",
  description:
    "Compará precios oficiales de nafta súper, premium, gasoil y GNC por provincia en YPF, Shell, Axion y Puma. Calculá descuentos bancarios, tanque lleno y costo de viaje.",
  metadataBase: new URL("https://llenalo-ar.vercel.app"),
  openGraph: {
    title: "Llenalo · Precios de Nafta en Argentina por Provincia",
    description:
      "Compará en un vistazo los precios oficiales de YPF, Shell, Axion y Puma en las 24 provincias de Argentina, aplicá descuentos bancarios y calculá tu viaje.",
    url: "https://llenalo-ar.vercel.app",
    siteName: "Llenalo",
    locale: "es_AR",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Llenalo — Comparador de precios de nafta y combustibles en Argentina",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Llenalo · Precios de Nafta en Argentina por Provincia",
    description:
      "Compará precios oficiales de YPF, Shell, Axion y Puma en las 24 provincias, descuentos bancarios y costo de viaje.",
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F4F2ED",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Azeret+Mono:wght@500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,700;1,9..144,500&family=Hanken+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased selection:bg-obsidian selection:text-surface">
        {children}
      </body>
    </html>
  );
}
