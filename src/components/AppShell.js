"use client";
import { useEffect, useState } from "react";
import { AppLink as Link } from "./AppLink";
import { usePathname, useRouter } from "next/navigation";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Icon } from "./Icon";
import { createClient } from "@/lib/supabase/client";
import { FavoritesProvider } from "@/hooks/useFavorites";
const links = [
  { href: "/", label: "Inicio", icon: "home" },
  { href: "/explorar", label: "Explorar", icon: "compass" },
  { href: "/recomendar", label: "Recomendar", icon: "plus" },
  { href: "/guardados", label: "Guardados", icon: "heart" },
];
export function AppShell({ children }) {
  const pathname = usePathname();
  const online = useOnlineStatus();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // A production PWA can remain registered when localhost switches to dev.
      // Remove only this app's worker/cache so dev HTML and JS cannot diverge.
      Promise.all([
        navigator.serviceWorker.getRegistrations().then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister())),
        ),
        caches.keys().then((keys) =>
          Promise.all(keys.filter((key) => key.startsWith("buenbocado-")).map((key) => caches.delete(key))),
        ),
      ]).catch((error) => console.warn("No se pudo limpiar el caché PWA de desarrollo", error));
      return;
    }
    if (process.env.NODE_ENV === "production")
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((error) =>
          console.error("No se pudo registrar el Service Worker", error),
        );
  }, []);
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let active = true;
    function updateAccount(account) {
      setUser(account);
      if (!account) {
        setStaff(false);
        return;
      }
      queueMicrotask(() => {
        supabase.rpc("is_staff").then(({ data: isStaff }) => {
          if (active) setStaff(Boolean(isStaff));
        });
      });
    }
    supabase.auth.getUser().then(({ data }) => {
      if (active) updateAccount(data.user);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      updateAccount(session?.user ?? null),
    );
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function logout() {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("No se pudo cerrar la sesión", error);
      return;
    }
    setUser(null);
    router.push("/");
    router.refresh();
  }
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
            {user && (
              <Link href="/perfil" aria-current={pathname === "/perfil" ? "page" : undefined}>
                Mi perfil
              </Link>
            )}
            {user && (
              <Link href="/mis-recomendaciones" aria-current={pathname === "/mis-recomendaciones" ? "page" : undefined}>
                Mis envíos
              </Link>
            )}
            {staff && (
              <Link href="/moderacion" aria-current={pathname === "/moderacion" ? "page" : undefined}>
                Moderación
              </Link>
            )}
          </nav>
          <div className="header-actions">
            <span className="city-label">
              <Icon name="pin" size={17} /> Villahermosa
            </span>
            <Link
              href="/recomendar"
              className="button button-outline button-small"
            >
              <Icon name="plus" size={17} /> Recomendar
            </Link>
            {user ? (
              <button className="header-account" onClick={logout} type="button">
                Cerrar sesión
              </button>
            ) : (
              <Link href="/login" className="header-account">
                Iniciar sesión
              </Link>
            )}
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
      <FavoritesProvider>
        <main id="contenido">{children}</main>
      </FavoritesProvider>
      <footer className="site-footer container">
        <div>
          <span className="footer-brand">
            BuenBocado<span>✳</span>
          </span>
          <p>Los buenos lugares se descubren juntos.</p>
          <nav className="footer-links" aria-label="Información legal">
            <Link href="/aviso-legal">Aviso legal</Link>
            <Link href="/privacidad">Privacidad</Link>
            <Link href="/cookies">Cookies</Link>
          </nav>
        </div>
        <span>
          Hecho con antojo en Tabasco.
          <br />
          <small>Prototipo · Comunidad gastronómica</small>
        </span>
      </footer>
      <nav className="bottom-nav" aria-label="Navegación móvil">
        {[...links, ...(user ? [{ href: "/perfil", label: "Perfil", icon: "home" }] : [])].map((link) => (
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
