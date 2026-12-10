import { AppLink as Link } from "@/components/AppLink";
import { Icon } from "@/components/Icon";
export const metadata = {
  title: "Sin conexión",
  description: "Contenido guardado de BuenBocado disponible sin conexión.",
  robots: { index: false, follow: false },
};
export default function OfflinePage() {
  return (
    <section className="container empty-state offline-page">
      <span className="empty-icon">
        <Icon name="wifi" size={38} />
      </span>
      <span className="eyebrow">Una pausa en la conexión</span>
      <h1>El antojo sigue aquí.</h1>
      <p>
        Esta página aún no está guardada. Puedes volver al inicio o consultar
        los lugares que ya visitaste. Tus borradores permanecen en este
        dispositivo.
      </p>
      <div className="offline-actions">
        <Link className="button button-primary" href="/">
          Volver al inicio
        </Link>
        <Link className="button button-outline" href="/recomendar">
          Abrir mi borrador
        </Link>
      </div>
    </section>
  );
}
