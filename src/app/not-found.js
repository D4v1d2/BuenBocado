import { AppLink as Link } from "@/components/AppLink";
export const metadata = {
  title: "Página no encontrada",
  robots: { index: false, follow: false },
};
export default function NotFound() {
  return (
    <section className="container empty-state">
      <span className="eyebrow">Nos falta ese bocado</span>
      <h1>No encontramos este lugar.</h1>
      <p>El enlace puede haber cambiado o ya no estar disponible. Vuelve al catálogo para descubrir otra opción.</p>
      <Link href="/explorar" className="button button-primary">
        Explorar lugares
      </Link>
    </section>
  );
}
