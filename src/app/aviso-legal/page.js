import { AppLink as Link } from "@/components/AppLink";

export const metadata = {
  title: "Aviso legal",
  description: "Condiciones de uso y datos de identificación de BuenBocado.",
  alternates: { canonical: "/aviso-legal" },
};

export default function LegalNoticePage() {
  return (
    <article className="container page-section legal-page">
      <span className="eyebrow">Información del sitio</span>
      <h1>Aviso legal.</h1>
      <p className="legal-updated">Última actualización: 10 de diciembre de 2026</p>
      <section>
        <h2>Responsables</h2>
        <p>BuenBocado es un proyecto comunitario administrado por Keyla Alejandra Castillo Rodriguez y Carlos David Avila Dominguez.</p>
        <p>Domicilio de contacto: Villahermosa, Tabasco, México. La dirección física completa está pendiente de actualización.</p>
        <p>Contacto: <a href="mailto:dd6163678@gmail.com">dd6163678@gmail.com</a>.</p>
      </section>
      <section>
        <h2>Uso del sitio</h2>
        <p>BuenBocado permite consultar lugares para comer y enviar recomendaciones, reseñas y fotografías. El catálogo y sus aportaciones son comunitarios; el equipo puede moderar o retirar contenido que infrinja estas condiciones o afecte a otras personas.</p>
        <p>Quien envía contenido declara que la información es veraz según su conocimiento y que cuenta con permiso para compartir el material. Las fotografías solo se publican después de revisión.</p>
        <p>La información de horarios, precios y establecimientos puede cambiar. Confírmala directamente con el negocio antes de visitarlo.</p>
      </section>
      <section>
        <h2>Propiedad intelectual</h2>
        <p>La interfaz, el nombre y los elementos gráficos de BuenBocado pertenecen al proyecto. Las aportaciones de usuarios conservan la titularidad de sus autores; al enviarlas, autorizan su almacenamiento y exhibición dentro del servicio para operar la comunidad, moderar el contenido y mostrar las recomendaciones aprobadas.</p>
      </section>
      <section>
        <h2>Enlaces y disponibilidad</h2>
        <p>El sitio puede enlazar a servicios de terceros, que se rigen por sus propios términos y avisos. BuenBocado procura mantener la plataforma disponible y segura, pero puede interrumpirla para mantenimiento o atender incidentes.</p>
      </section>
      <p>Consulta también el <Link href="/privacidad">aviso de privacidad</Link> y el <Link href="/cookies">aviso de cookies y almacenamiento local</Link>.</p>
    </article>
  );
}
