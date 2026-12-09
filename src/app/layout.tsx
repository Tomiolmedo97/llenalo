import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Llenalo · Comparador de Precios de Nafta y Combustibles en Argentina",
  description:
    "Compará precios de nafta súper, premium, gasoil y GNC por provincia en estaciones YPF, Shell, Axion y Puma de toda la Argentina con datos oficiales de la Secretaría de Energía.",
  metadataBase: new URL("https://llenalo-ar.vercel.app"),
  openGraph: {
    title: "Llenalo · Precios de Nafta en Argentina por Provincia",
    description:
      "Compará en un vistazo los precios oficiales de YPF, Shell, Axion y Puma en las 24 provincias de Argentina y calculá cuánto ahorrás al llenar el tanque.",
    url: "https://llenalo-ar.vercel.app",
    siteName: "Llenalo",
    locale: "es_AR",
    type: "website",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F5F2",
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
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F5F5F2] text-[#0E1013] antialiased selection:bg-[#0E1013] selection:text-white">
        {children}
      </body>
    </html>
  );
}
