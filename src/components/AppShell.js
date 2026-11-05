"use client";
import { useEffect } from "react";
import { AppLink as Link } from "./AppLink";
import { usePathname } from "next/navigation";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Icon } from "./Icon";
const links = [
  { href: "/", label: "Inicio", icon: "home" },
  { href: "/explorar", label: "Explorar", icon: "compass" },
  { href: "/recomendar", label: "Recomendar", icon: "plus" },
  { href: "/guardados", label: "Guardados", icon: "heart" },
];
export function AppShell({ children }) {
  const pathname = usePathname();
  const online = useOnlineStatus();
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((error) =>
          console.error("No se pudo registrar el Service Worker", error),
        );
  }, []);
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !online ||
      !("serviceWorker" in navigator)
    )
      return;
    let active = true;
    navigator.serviceWorker.ready.then((registration) => {
      if (active)
        registration.active?.postMessage({
          type: "CACHE_PUBLIC_PAGE",
          url: window.location.href,
          assets: Array.from(
            document.images,
            (image) => image.currentSrc || image.src,
          ),
        });
    });
    return () => {
      active = false;
    };
  }, [pathname, online]);
  return (
    <>
      <a className="skip-link" href="#contenido">
        Ir al contenido
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand" aria-label="BuenBocado, inicio">
            <span className="brand-mark">
              <Icon name="utensils" size={25} />
            </span>
            <span>
              Buen<span className="brand-accent">Bocado</span>
              <small>DESCUBRE · RECOMIENDA · COMPARTE</small>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Navegación principal">
            {links
              .filter((link) => link.href !== "/recomendar")
              .map((link) => (
                <Link
                  href={link.href}
                  key={link.href}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className={pathname === link.href ? "active" : ""}
                >
                  {link.href === "/guardados" && (
                    <Icon name="heart" size={18} />
                  )}
                  {link.label}
                </Link>
              ))}
          </nav>
          <div className="header-actions">
            <span className="city-label">
              <Icon name="pin" size={17} /> Villahermosa
            </span>
            <Link
              href="/recomendar"
              className="button button-primary button-small"
            >
              <Icon name="plus" size={17} /> Recomendar
            </Link>
          </div>
        </div>
      </header>
      {!online && (
        <div className="offline-banner" role="status">
          <Icon name="wifi" size={18} />
          Sin conexión. Mostrando contenido guardado; tus recomendaciones pueden
          conservarse como borradores.
        </div>
      )}
      <main id="contenido">{children}</main>
      <footer className="site-footer container">
        <div>
          <span className="footer-brand">
            BuenBocado<span>✳</span>
          </span>
          <p>Los buenos lugares se descubren juntos.</p>
        </div>
        <span>
          Hecho con antojo en Tabasco.
          <br />
          <small>Prototipo · Comunidad gastronómica</small>
        </span>
      </footer>
      <nav className="bottom-nav" aria-label="Navegación móvil">
        {links.map((link) => (
          <Link
            href={link.href}
            key={link.href}
            className={pathname === link.href ? "active" : ""}
            aria-current={pathname === link.href ? "page" : undefined}
          >
            <Icon name={link.icon} size={21} />
            <span>{link.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
