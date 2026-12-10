export const metadata = {
  title: "Aviso de privacidad",
  description: "Conoce cómo BuenBocado utiliza y protege tus datos personales.",
  alternates: { canonical: "/privacidad" },
};

export default function PrivacyPage() {
  return (
    <article className="container page-section legal-page">
      <span className="eyebrow">Tus datos, con claridad</span>
      <h1>Aviso de privacidad.</h1>
      <p className="legal-updated">Última actualización: 10 de diciembre de 2026</p>
      <p>Este aviso describe el tratamiento de datos de BuenBocado, proyecto comunitario administrado por Keyla Alejandra Castillo Rodriguez y Carlos David Avila Dominguez. Domicilio de contacto: Villahermosa, Tabasco, México; la dirección física completa está pendiente de actualización. Para consultas de privacidad y solicitudes de derechos ARCO: <a href="mailto:dd6163678@gmail.com">dd6163678@gmail.com</a>.</p>
      <section>
        <h2>Datos que tratamos</h2>
        <ul>
          <li>Cuenta: correo electrónico, identificador interno y nombre visible del perfil.</li>
          <li>Contenido que decides enviar: nombre y ubicación del establecimiento, horarios, especialidad, teléfono o sitio público, reseñas, calificaciones y fotografías.</li>
          <li>Datos de uso necesarios para el servicio: favoritos guardados, estado de moderación, registros técnicos de seguridad y preferencias locales del navegador.</li>
        </ul>
        <p>No solicitamos datos personales sensibles. Evita incluir información privada tuya o de otras personas en las recomendaciones y fotografías.</p>
      </section>
      <section>
        <h2>Finalidades</h2>
        <ul>
          <li>Crear y proteger tu cuenta, confirmar el correo y permitir el acceso.</li>
          <li>Guardar tus favoritos y mostrar tus envíos, reseñas y estado de moderación.</li>
          <li>Revisar, publicar o retirar contenido aportado por la comunidad.</li>
          <li>Prevenir abuso, proteger el servicio, atender solicitudes de privacidad y mantener estadísticas agregadas de visitas.</li>
        </ul>
        <p>Tu correo no se publica. El nombre visible, las reseñas aprobadas y las recomendaciones que apruebe la moderación sí pueden aparecer públicamente. El teléfono y sitio que compartas se consideran información pública del establecimiento.</p>
      </section>
      <section>
        <h2>Proveedores y transferencias</h2>
        <p>BuenBocado utiliza Supabase para autenticación, base de datos y almacenamiento de fotografías, y Vercel para alojamiento y estadísticas web. Estos proveedores tratan información técnica y datos necesarios para prestar el servicio conforme a sus condiciones. La infraestructura puede procesar datos fuera de México según la región configurada por cada proveedor.</p>
        <p>Si eliges compartir una página mediante WhatsApp, se abrirá ese servicio con un mensaje que contiene el enlace público de BuenBocado; no enviamos tu correo ni tu perfil en ese enlace.</p>
        <p>Vercel Web Analytics genera estadísticas agregadas y declara no usar cookies para identificar visitantes. Las estadísticas se utilizan para conocer visitas y páginas consultadas; no se venden los datos personales.</p>
      </section>
      <section>
        <h2>Conservación y seguridad</h2>
        <p>Conservamos los datos mientras la cuenta y el contenido sean necesarios para operar la comunidad, atender obligaciones y resolver reportes. Las fotografías se almacenan en buckets privados y se muestran mediante enlaces temporales cuando una recomendación se publica. Aplicamos autenticación, permisos por cuenta y revisión de contenido; ninguna transmisión o almacenamiento en Internet puede garantizar riesgo cero.</p>
      </section>
      <section>
        <h2>Derechos ARCO y revocación</h2>
        <p>Puedes solicitar acceso, rectificación, cancelación u oposición, así como revocar tu consentimiento, escribiendo a <a href="mailto:dd6163678@gmail.com">dd6163678@gmail.com</a> desde el correo de tu cuenta. Indica tu nombre, el correo asociado, el derecho que deseas ejercer y los datos necesarios para localizar la información. También puedes solicitar la eliminación de tu cuenta. Atenderemos la solicitud conforme al procedimiento y plazos legales aplicables.</p>
      </section>
      <section>
        <h2>Cambios al aviso</h2>
        <p>Publicaremos cualquier cambio en esta página y actualizaremos la fecha indicada al inicio. El aviso aplica desde que se pone a disposición de las personas usuarias.</p>
      </section>
    </article>
  );
}
