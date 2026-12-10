# BuenBocado

Una comunidad gastronómica para descubrir y recomendar pequeños lugares para comer. El proyecto empieza en Villahermosa, Tabasco, con una interfaz pensada primero para celulares y una base PWA.

## Primera versión

- Inicio con búsqueda y categorías de comida.
- Catálogo con filtros por texto, categoría, presupuesto y colonia, y orden por calificación o precio.
- Fichas públicas con fotografía, especialidad, ubicación y reseña ilustrativa.
- Favoritos locales para visitas sin cuenta y sincronizados con Supabase al iniciar sesión.
- Formulario de recomendación que conserva un borrador y hasta tres fotografías en IndexedDB. Incluye especialidad, horarios, teléfono y sitio/redes del negocio.
- Perfil editable y página privada para consultar recomendaciones y reseñas propias.
- Avisos legal, de privacidad y cookies; formularios con honeypot y permisos de Supabase por cuenta.
- SEO técnico con metadatos, Open Graph, datos estructurados, `sitemap.xml` y `robots.txt`.
- Vercel Web Analytics y optimización automática AVIF/WebP para fotografías.
- Compartir BuenBocado por WhatsApp desde el inicio.
- Manifiesto, íconos PNG, navegación móvil, pantalla offline y Service Worker para producción.
- API pública de lectura: `GET /api/lugares?q=cafe&categoria=Café%20y%20postres&precio=2&colonia=Centro`.

**Los seis lugares del catálogo son ficticios.** Las calificaciones y reseñas también son ejemplos. Las fotografías ilustrativas se distribuyen localmente para no depender de un servicio externo al abrir la app.

Los borradores se conservan localmente, incluso sin conexión. Para publicar una recomendación se necesita una cuenta y conexión; el contenido pasa por revisión antes de aparecer en el catálogo. Sin Supabase configurado, el sitio muestra los datos ficticios del prototipo y los favoritos se guardan en este navegador.

## Desarrollo local

Requiere Node.js compatible con Next.js 16 y npm.

```bash
npm ci
npm run dev
```

Abre http://localhost:3000. El Service Worker se registra únicamente en producción, para evitar que el caché interfiera con las ediciones.

## Probar la PWA

```bash
npm run build
npm run start
```

Si Turbopack no puede crear sus procesos en tu entorno, la compilación también está comprobada con Webpack:

```bash
npm run build -- --webpack
npm run start
```

`postbuild` genera `public/sw-build.js` con el identificador del build. Este archivo no se versiona; el Service Worker lo usa para separar los cachés de cada compilación.

En localhost puedes probar el Service Worker. Para instalar desde otro dispositivo se necesita servir la app por HTTPS. Las pruebas automatizadas usan Chrome; la instalación real en Android y iPhone queda pendiente de verificación.

1. Abre el inicio y espera a que el Service Worker esté activo.
2. Entra a una ficha y permite que se cargue su fotografía.
3. Activa **Offline** en las herramientas del navegador y recarga la ficha.
4. Comprueba que la ficha y su foto siguen visibles, junto al aviso sin conexión.
5. Abre **Recomendar**, escribe y adjunta una fotografía, y pulsa **Guardar borrador**.
6. Recarga: el texto y la fotografía deben recuperarse sin indicar que se publicaron.

Solo están disponibles offline el shell precargado y el contenido público previamente guardado. Las páginas de cuenta y las operaciones de escritura no se cachean. El formulario conserva el borrador en IndexedDB; enviar recomendaciones y consultar favoritos sincronizados requiere conexión.

La navegación offline usa documentos completos para evitar mezclar las respuestas RSC de Next.js con el HTML. Los recursos públicos tienen límites de entradas y una caducidad de siete días; el shell dura hasta renovar la compilación. Una versión nueva del Service Worker espera a que se cierren las pestañas anteriores.

Si cambias entre producción y desarrollo en el mismo puerto, desregistra el Service Worker anterior desde **Application → Service Workers**. No borres IndexedDB si quieres conservar tu borrador.

## Pruebas automatizadas

Después de compilar:

```bash
npm run test:e2e
```

Las pruebas de Playwright comprueban búsqueda sin acentos, filtros combinados, estados vacíos, persistencia de favoritos, navegación desde una ficha consultada sin red, recuperación de texto y fotos del borrador, API y recursos del manifiesto. Se ejecutan en tamaños de escritorio y Pixel 7; la emulación móvil no sustituye una prueba de instalación en un teléfono real.

En macOS se usa Google Chrome si está instalado. En otros entornos puedes instalar Chromium con `npx playwright install chromium` o indicar `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. El servidor de pruebas usa el puerto 3100. Las capturas y trazas quedan en `test-results/`, sin versionarse.

## Estructura

```text
src/app/             Rutas públicas, formulario, guardados y API
src/components/      Interfaz reutilizable y navegación
src/hooks/           Estado de conexión y favoritos
src/lib/             Datos de ejemplo, filtros e IndexedDB
public/images/       Fotografías ilustrativas del catálogo
public/icons/        Íconos de instalación
public/manifest.json Manifiesto PWA
public/sw.js         Caché público y respaldo offline
scripts/             Preparación del Service Worker para cada build
tests/               Pruebas de navegador
```

Las páginas públicas usan Server Components y consultan los lugares aprobados de Supabase cuando está configurado; en el prototipo sin configuración usan los datos ilustrativos locales. Los filtros, favoritos y borradores usan componentes cliente.

La cabecera `X-BuenBocado-Public: 1` identifica expresamente documentos aptos para caché offline. Las páginas públicas no entregan contenido personalizado; cualquier ruta que lo haga debe quedar fuera de esta lista y del shell del Service Worker.

## Cuentas con Supabase

La aplicación incluye registro con correo y contraseña, inicio y cierre de sesión, confirmación por correo y renovación de sesión mediante cookies.

1. Crea un proyecto en Supabase y copia la URL del proyecto y la clave publicable (anon).
2. Copia `.env.example` como `.env.local` en la carpeta `buenbocado` y completa las variables:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publicable
   ```

3. En **Authentication → URL Configuration**, configura el sitio local `http://localhost:3000` y añade `http://localhost:3000/auth/callback` a las URL de redirección. Al publicar, agrega también el dominio de Vercel y su ruta `/auth/callback`.
4. En Vercel, define las dos variables de entorno para Preview y Production, y vuelve a desplegar.

Las variables no se incluyen en Git. Sin ellas, el resto del sitio sigue funcionando con datos de ejemplo y los formularios de cuenta indican que Supabase necesita configuración.

### Esquema de base de datos

El esquema inicial está en [`supabase/schema.sql`](supabase/schema.sql). En Supabase, abre **SQL Editor**, pega y ejecuta el archivo completo. Crea perfiles al registrarse, categorías, lugares, horarios, recomendaciones, fotos, reseñas, favoritos, reportes y una bitácora de moderación. El propio SQL habilita RLS y crea buckets privados para fotos. Ejecuta después, en orden, `001_moderate_recommendations.sql` y `002_recommendation_details.sql` desde [`supabase/migrations`](supabase/migrations/). Si ya cargaste el esquema, basta con ejecutar estas migraciones nuevas. La segunda habilita los nuevos campos y actualiza la aprobación para conservarlos en el catálogo.

Después de registrar y confirmar tu propia cuenta, ejecuta el bloque opcional del final del SQL para asignarle el rol `admin`. La app ya envía recomendaciones, guarda favoritos por cuenta, muestra lugares aprobados y ofrece una cola de moderación. Los borradores continúan en el dispositivo para que se puedan editar sin conexión.

## Enlaces

- Repositorio: https://github.com/D4v1d2/BuenBocado
- Sitio en Vercel: https://buen-bocado-seven.vercel.app

En Vercel, habilita **Web Analytics** en el proyecto para que comience la recopilación agregada de visitas. Vercel declara que sus estadísticas no usan cookies.

## Fotografías

Fotografías ilustrativas de Unsplash, descargadas al proyecto:

- [Tacos](https://images.unsplash.com/photo-1551504734-5ee1c4a1479b) · identificador `photo-1551504734-5ee1c4a1479b`.
- Comida · `photo-1547592180-85f173990554`.
- Café · `photo-1442512595331-e89e73853f31`.
- Platillo · `photo-1559847844-5315695dadae`.
- Postre · `photo-1488477181946-6428a0291777`.

Las imágenes no representan a los negocios ficticios del catálogo.
