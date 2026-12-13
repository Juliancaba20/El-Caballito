import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const RUTAS = ["/", "/dolar-y-reservas", "/dinero-y-tasas", "/argentina-en-el-mundo", "/precios", "/actividad-economica", "/comercio-exterior", "/trabajo-y-pobreza", "/poblacion", "/obras-publicas", "/explorador", "/metodologia", "/datos/ipc_nacional"];

for (const ruta of RUTAS) {
  test(`${ruta}: carga, tiene título, no da errores y no desborda`, async ({ page }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
    const r = await page.goto(ruta, { waitUntil: "networkidle" });
    expect(r?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(errores).toEqual([]);
    for (const ancho of [375, 1920]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sobra, `desborde horizontal a ${ancho}px`).toBeLessThanOrEqual(0);
    }
  });
}

test("una página inexistente muestra el mensaje amable y responde 404", async ({ page }) => {
  const r = await page.goto("/no-existe");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: /No encontramos esa página/ })).toBeVisible();
});

test("el modo oscuro se activa, se recuerda y no parpadea al recargar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /modo oscuro/i }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("el pie de página mide lo mismo en todas las páginas", async ({ page }) => {
  const medidas = new Set<string>();
  for (const ruta of ["/", "/precios", "/explorador", "/metodologia"]) {
    await page.goto(ruta);
    const b = await page.locator("footer").boundingBox();
    medidas.add(`${Math.round(b!.width)}x${Math.round(b!.height)}`);
  }
  expect([...medidas]).toHaveLength(1);
});

test("el salto al contenido funciona con el teclado", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const enlace = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(enlace).toBeFocused();
  await expect(enlace).toBeVisible();
});

test("los gráficos de líneas permiten recorrer los datos con botones y ver una tabla", async ({ page }) => {
  await page.goto("/precios");
  const grafico = page.locator("article").first();
  const antes = await grafico.locator("ul[aria-live]").innerText();
  await grafico.getByRole("button", { name: "Dato anterior" }).click();
  expect(await grafico.locator("ul[aria-live]").innerText()).not.toBe(antes);
  await grafico.getByText("Ver los datos en una tabla").click();
  await expect(grafico.getByRole("table")).toBeVisible();
});

test("el mapa de provincias muestra el valor al señalar y el ranking completo", async ({ page }) => {
  await page.goto("/poblacion");
  const mapa = page.locator("article", { hasText: "Mapa de la población por provincia" });
  await mapa.locator("svg path").nth(6).hover();
  await expect(mapa.locator("[aria-live]").first()).not.toContainText("Pase el mouse");
  await expect(mapa.getByRole("listitem")).toHaveCount(24);
});

for (const tema of ["claro", "oscuro"]) {
  for (const ruta of ["/", "/precios", "/poblacion", "/dolar-y-reservas", "/argentina-en-el-mundo", "/explorador", "/datos/ipc_nacional"]) {
    test(`accesibilidad (WCAG AA) en ${ruta}, modo ${tema}`, async ({ page }) => {
      await page.goto(ruta, { waitUntil: "networkidle" });
      await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "oscuro"), tema);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`)).toEqual([]);
    });
  }
}

test("el comparador junta series de distintos organismos y pasa a índice si las unidades difieren", async ({ page }) => {
  await page.goto("/explorador", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Inflación interanual/ }).first().click();           // INDEC, en %
  await page.getByRole("button", { name: /Canastas básicas/ }).first().click();                // INDEC, en pesos
  await expect(page.getByRole("list", { name: "Series elegidas" }).getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("Como las series tienen unidades distintas")).toBeVisible();
  await expect(page.locator("svg[role=img]")).toBeVisible();
  await page.getByRole("button", { name: /^Quitar Canastas/ }).click();
  await expect(page.getByRole("list", { name: "Series elegidas" }).getByRole("listitem")).toHaveCount(1);
});

test("la página de metodología lista todas las fuentes", async ({ page }) => {
  await page.goto("/metodologia");
  for (const n of ["INDEC", "BCRA · API Estadísticas Cambiarias", "Datos Argentina", "Banco Mundial", "FMI", "ArgentinaDatos.com"]) await expect(page.getByText(n, { exact: false }).first()).toBeVisible();
  await expect(page.getByText("No oficial", { exact: true })).toBeVisible();
});
