export const metadata = {
  title: "Aviso de cookies",
  description: "Información sobre cookies, almacenamiento local y funcionamiento offline de BuenBocado.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return (
    <article className="container page-section legal-page">
      <span className="eyebrow">Tecnologías del sitio</span>
      <h1>Aviso de cookies.</h1>
      <p className="legal-updated">Última actualización: 10 de diciembre de 2026</p>
      <p>BuenBocado utiliza cookies y tecnologías similares solo para que el sitio funcione, conservar tu sesión y recordar datos que tú eliges guardar.</p>
      <section>
        <h2>Cookies esenciales</h2>
        <p>Supabase Auth utiliza cookies de sesión necesarias para iniciar, mantener y cerrar sesión de forma segura. No se usan para publicidad ni para seguirte en otros sitios.</p>
      </section>
      <section>
        <h2>Almacenamiento en tu dispositivo</h2>
        <p>Los favoritos de personas sin sesión y los borradores de recomendaciones se guardan en el almacenamiento local e IndexedDB del navegador. El Service Worker puede conservar páginas públicas y recursos para que el sitio funcione sin conexión. Puedes borrar esos datos desde la configuración del navegador; hacerlo puede eliminar borradores no enviados y cerrar la sesión.</p>
      </section>
      <section>
        <h2>Estadísticas</h2>
        <p>En producción usamos Vercel Web Analytics para medir visitas y páginas consultadas de forma agregada. Vercel indica que esta herramienta no utiliza cookies y que genera un identificador temporal a partir de la solicitud, que no permite seguir a una persona entre sitios o días. Puedes consultar más detalles en la <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noreferrer">política de privacidad de Analytics de Vercel</a>.</p>
      </section>
      <section>
        <h2>Cómo administrar estos datos</h2>
        <p>Puedes cerrar sesión desde el menú de la aplicación y administrar cookies, almacenamiento del sitio e IndexedDB desde el navegador. Deshabilitar cookies esenciales impide que el inicio de sesión funcione. Consulta el <a href="/privacidad">aviso de privacidad</a> para conocer el tratamiento general de datos.</p>
      </section>
    </article>
  );
}
