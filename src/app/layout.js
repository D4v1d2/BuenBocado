import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { Analytics } from "@vercel/analytics/next";
import { JsonLd } from "@/components/JsonLd";

const siteUrl = "https://buen-bocado-seven.vercel.app";

export const metadata = {
  title: {
    default: "BuenBocado · Descubre dónde comer",
    template: "%s | BuenBocado",
  },
  description:
    "Descubre y recomienda pequeños lugares para comer. Una comunidad gastronómica que empieza en Villahermosa, Tabasco.",
  metadataBase: new URL(siteUrl),
  applicationName: "BuenBocado",
  twitter: {
    card: "summary_large_image",
    title: "BuenBocado · Descubre dónde comer",
    description:
      "Descubre y recomienda pequeños lugares para comer en Villahermosa, Tabasco.",
    images: ["/images/tacos.jpg"],
  },
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: "BuenBocado",
    title: "BuenBocado · Descubre dónde comer",
    description:
      "Descubre y recomienda pequeños lugares para comer en Villahermosa, Tabasco.",
    images: [{ url: "/images/tacos.jpg", width: 1100, height: 733, alt: "Tacos, fotografía ilustrativa de BuenBocado" }],
  },
  manifest: "/manifest.json",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: "BuenBocado",
    statusBarStyle: "default",
  },
};
export const viewport = {
  themeColor: "#B64120",
  width: "device-width",
  initialScale: 1,
};
export default function RootLayout({ children }) {
  return (
    <html lang="es-MX" data-scroll-behavior="smooth">
      <body>
        <JsonLd data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "BuenBocado",
          url: siteUrl,
          inLanguage: "es-MX",
          description: "Descubre y recomienda lugares para comer en Villahermosa, Tabasco.",
          potentialAction: {
            "@type": "SearchAction",
            target: `${siteUrl}/explorar?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }} />
        <AppShell>{children}</AppShell>
        <Analytics />
      </body>
    </html>
  );
}
