# BuenBocado

Una comunidad gastronómica para descubrir y recomendar pequeños lugares para comer. El proyecto empieza en Villahermosa, Tabasco, con una interfaz pensada primero para celulares y una base PWA.

## Primera versión

- Inicio con búsqueda y categorías de comida.
- Catálogo con filtros por texto, categoría, presupuesto y colonia, y orden por calificación o precio.
- Fichas públicas con fotografía, especialidad, ubicación y reseña ilustrativa.
- Favoritos persistidos en este navegador con `localStorage`.
- Formulario de recomendación que conserva un borrador y hasta tres fotografías en IndexedDB. Se pueden guardar campos incompletos.
- Manifiesto, íconos PNG, navegación móvil, pantalla offline y Service Worker para producción.
- API pública de lectura: `GET /api/lugares?q=cafe&categoria=Café%20y%20postres&precio=2&colonia=Centro`.

**Los seis lugares del catálogo son ficticios.** Las calificaciones y reseñas también son ejemplos. Las fotografías ilustrativas se distribuyen localmente para no depender de un servicio externo al abrir la app.

Esta etapa no incluye cuentas, PostgreSQL, publicación de aportaciones, moderación ni almacenamiento de fotos en el servidor. Los favoritos y el borrador pertenecen al navegador y no se sincronizan entre dispositivos. Se conserva un único borrador; al guardar de nuevo se actualiza. Borrar los datos del navegador elimina esta información.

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

Solo están disponibles offline el shell precargado y el contenido público previamente guardado. Las páginas de cuenta y las operaciones de escritura no se cachean. El formulario de recomendación es un shell estático; su contenido personal se guarda exclusivamente en IndexedDB. Los favoritos se consultan en una página que requiere red en esta etapa.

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

Las páginas públicas usan Server Components. El inicio y las fichas de ejemplo se prerenderizan; explorar se renderiza en el servidor para admitir búsquedas por URL. Los filtros, favoritos y borradores usan componentes cliente.

La cabecera `X-BuenBocado-Public: 1` identifica expresamente documentos aptos para caché offline. Si una ruta empieza a entregar contenido personalizado, debe retirarse de esta lista en `next.config.mjs` y del shell del Service Worker antes de incorporar autenticación.

## Siguiente etapa

Conectar PostgreSQL, implementar registro e inicio de sesión, validar aportaciones en el servidor, almacenar fotografías en un servicio de objetos y añadir el flujo de publicación y moderación. Los borradores seguirán pendientes hasta que la persona confirme su envío con conexión.

## Fotografías

Fotografías ilustrativas de Unsplash, descargadas al proyecto:

- [Tacos](https://images.unsplash.com/photo-1551504734-5ee1c4a1479b) · identificador `photo-1551504734-5ee1c4a1479b`.
- Comida · `photo-1547592180-85f173990554`.
- Café · `photo-1442512595331-e89e73853f31`.
- Platillo · `photo-1559847844-5315695dadae`.
- Postre · `photo-1488477181946-6428a0291777`.

Las imágenes no representan a los negocios ficticios del catálogo.
