// Dólar blue, MEP, contado con liquidación y riesgo país: no los publica ningún organismo oficial por API.
// Se toman de ArgentinaDatos.com (API pública NO oficial) y el sitio lo aclara en cada gráfico.
import { readFile } from "node:fs/promises";
import { HOY, dormir, pedirJSON, guardarSerie } from "./lib-http.mjs";

const BASE = process.env.ARGENTINADATOS_BASE ?? "https://api.argentinadatos.com";

try {
  const config = JSON.parse(await readFile("config/series.json", "utf8")).filter((c) => c.mercado);
  for (const c of config) {
    try {
      const previo = JSON.parse(await readFile(`data/series/${c.clave}.json`, "utf8").catch(() => "null"));
      if (previo?.origen === "bcra" && previo.ultima && HOY - Date.parse(previo.ultima) <= 20 * 86400000) { console.log(`= ${c.clave}: ya cubierta por el BCRA (último dato ${previo.ultima}).`); continue; }
      const j = await pedirJSON(`${BASE}${c.mercado.ruta}`);
      const filas = (Array.isArray(j) ? j : []).map((r) => ({ f: String(r.fecha ?? "").slice(0, 10), y: Number(r[c.mercado.campo]) }))
        .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.f) && Number.isFinite(p.y)).sort((a, b) => a.f.localeCompare(b.f));
      if (filas.length < (c.minPuntos ?? 24)) throw new Error(`solo ${filas.length} datos`);
      const r = await guardarSerie({ clave: c.clave, id: `argentinadatos${c.mercado.ruta.replaceAll("/", "_")}`, titulo: c.titulo, fuenteTexto: "ArgentinaDatos.com (API pública no oficial; datos de mercado)", origen: "mercado", unidadApi: c.mercado.unidad ?? "", frecOriginal: "dia", filas });
      console.log(`✔ ${c.clave} ← ArgentinaDatos ${c.mercado.ruta} ${r.n} datos, último ${r.ultima}`);
    } catch (e) { console.log(`⚠ ${c.clave}: ${e.message}`); }
    await dormir(300);
  }
} catch (e) {
  console.log(`⚠ No se pudo consultar ArgentinaDatos: ${e.message}`);
}
