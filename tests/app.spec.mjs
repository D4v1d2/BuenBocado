import { test, expect } from "playwright/test";
import { fileURLToPath } from "node:url";

async function waitForWorker(page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
}

test("búsqueda, filtros y favoritos persisten al recargar", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Los mejores bocados",
  );
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await page.screenshot({
    path: test.info().outputPath("inicio.png"),
    fullPage: true,
  });
  await page.getByLabel("Busca un lugar, comida o colonia").fill("cafe");
  await page.getByRole("button", { name: "Explorar", exact: true }).click();
  await expect(page.locator(".place-card")).toHaveCount(2);
  await page.getByRole("button", { name: "Comida casera" }).click();
  await expect(
    page.getByRole("heading", { name: "Todavía no encontramos ese bocado" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Limpiar filtros" }).first().click();
  await expect(page.locator(".place-card")).toHaveCount(6);
  await page.getByRole("combobox", { name: /^Presupuesto/ }).selectOption("1");
  await page.getByRole("combobox", { name: /^Zona/ }).selectOption("Centro");
  await expect(page.locator(".place-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Añadir a guardados: Taquitos del Barrio" })
    .click();
  await page.goto("/guardados");
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Quitar de guardados: Taquitos del Barrio",
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".place-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Quitar de guardados: Taquitos del Barrio" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Tu lista empieza con un antojo" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("ficha consultada y borrador con foto sobreviven sin conexión", async ({
  page,
  context,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await waitForWorker(page);
  // Client navigation must save an HTML document too, not only an RSC payload.
  await page
    .getByRole("link", { name: "Taquitos del Barrio", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Taquitos del Barrio",
  );
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const keys = await caches.keys();
        const cache = await caches.open(
          keys.find((key) => key.startsWith("buenbocado-pages-")),
        );
        return Boolean(await cache.match(location.href));
      }),
    )
    .toBe(true);
  await expect
    .poll(() =>
      page
        .locator(".detail-photo img")
        .evaluate((image) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  await expect
    .poll(() =>
      page
        .locator(".detail-photo img")
        .evaluate(async (image) =>
          Boolean(await caches.match(image.currentSrc, { ignoreVary: true })),
        ),
    )
    .toBe(true);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.clearBrowserCache");
  await cdp.detach();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Taquitos del Barrio",
  );
  await expect(page.locator(".offline-banner")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".detail-photo img")
        .evaluate((image) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  await page
    .locator(
      ".site-header a[href='/recomendar'], .bottom-nav a[href='/recomendar']",
    )
    .filter({ visible: true })
    .first()
    .click();
  await expect(
    page.getByRole("button", { name: "Guardar borrador" }),
  ).toBeEnabled();
  await page.getByLabel("Nombre del lugar").fill("Mi hallazgo local");
  await page
    .getByLabel("¿Por qué lo recomiendas?")
    .fill("Aquí preparan una comida que vale la pena compartir.");
  await page
    .getByLabel("Adjuntar fotografías")
    .setInputFiles(
      fileURLToPath(new URL("../public/icons/icon-192.png", import.meta.url)),
    );
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await expect(page.locator(".success-message")).toContainText(
    "Borrador guardado sin conexión",
  );
  await page.reload();
  await expect(page.getByLabel("Nombre del lugar")).toHaveValue(
    "Mi hallazgo local",
  );
  await expect(page.locator(".photo-preview")).toHaveCount(1);
  await expect(page.locator(".success-message")).toContainText(
    "Aún no está publicado",
  );
  await expect
    .poll(() =>
      page
        .locator(".photo-preview img")
        .evaluate((image) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  await page.screenshot({
    path: test.info().outputPath("borrador-offline.png"),
    fullPage: true,
  });
  expect(errors).toEqual([]);
});

test("API pública filtra y manifiesto referencia íconos válidos", async ({
  request,
}) => {
  const response = await request.get("/api/lugares?q=cafe&precio=2");
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.demo).toBe(true);
  expect(data.total).toBe(2);
  const manifest = await (await request.get("/manifest.json")).json();
  expect(manifest.lang).toBe("es-MX");
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  }
  expect((await request.get("/sw-build.js")).status()).toBe(200);
});
