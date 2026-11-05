import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata = {
  title: {
    default: "BuenBocado · Descubre dónde comer",
    template: "%s | BuenBocado",
  },
  description:
    "Descubre y recomienda pequeños lugares para comer. Una comunidad gastronómica que empieza en Villahermosa, Tabasco.",
  manifest: "/manifest.json",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: "BuenBocado",
    statusBarStyle: "default",
  },
};
export const viewport = {
  themeColor: "#D65A31",
  width: "device-width",
  initialScale: 1,
};
export default function RootLayout({ children }) {
  return (
    <html lang="es-MX">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
