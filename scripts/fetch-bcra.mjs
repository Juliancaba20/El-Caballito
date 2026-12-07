// Descarga variables del Banco Central (API Estadísticas Monetarias v4.0, sin clave) para las series de config/series.json
// que tienen un bloque "bcra". Se actualiza a diario. Nunca interrumpe el resto del proceso.
import { readFile } from "node:fs/promises";
import { HOY, dormir, iso, pedirJSON, guardarSerie } from "./lib-http.mjs";

const BASE = process.env.BCRA_BASE ?? "https://api.bcra.gob.ar/estadisticas/v4.0";
const LIMITE_DIAS = { D: 20, M: 130, T: 320, Q: 320 }; // atraso máximo aceptable del último dato, según periodicidad
const FREC = { D: "dia", M: "mes", T: "trimestre", Q: "trimestre" };

async function catalogo() {
  const todo = [];
  for (let offset = 0; offset < 10000; offset += 1000) {
    const j = await pedirJSON(`${BASE}/monetarias?limit=1000&offset=${offset}`);
    todo.push(...(j.results ?? []));
    if (!(j.results?.length) || todo.length >= (j.metadata?.resultset?.count ?? 0)) break;
    await dormir(300);
  }
  return todo;
}

async function bajar(v) {
  const desde = v.periodicidad === "D" ? "2003-01-01" : "1990-01-01", filas = [];
  for (let offset = 0; offset < 30000; offset += 3000) {
    const j = await pedirJSON(`${BASE}/monetarias/${v.idVariable}?${new URLSearchParams({ desde, hasta: iso(HOY), limit: "3000", offset: String(offset) })}`);
    const det = j.results?.[0]?.detalle ?? [];
    filas.push(...det.map((d) => ({ f: String(d.fecha).slice(0, 10), y: Number(d.valor) })));
    if (det.length < 3000) break;
    await dormir(300);
  }
  const unicas = new Map(filas.map((p) => [p.f, p]));
  return [...unicas.values()].sort((a, b) => a.f.localeCompare(b.f));
}

try {
  const config = JSON.parse(await readFile("config/series.json", "utf8")).filter((c) => c.bcra);
  if (config.length) {
    const cat = await catalogo();
    console.log(`BCRA: ${cat.length} variables en el catálogo.`);
    for (const c of config) {
      const b = c.bcra, re = new RegExp(b.buscar, "i"), ex = b.excluir && new RegExp(b.excluir, "i");
      const cand = cat.filter((v) => re.test(v.descripcion) && !(ex && ex.test(v.descripcion)) && (!b.periodicidad || v.periodicidad === b.periodicidad))
        .sort((x, y) => (y.idVariable === b.id) - (x.idVariable === b.id) || String(y.ultFechaInformada).localeCompare(String(x.ultFechaInformada)));
      const motivos = [];
      let hecho = false;
      for (const v of cand) {
        const atraso = (HOY - Date.parse(v.ultFechaInformada)) / 86400000;
        if (!(atraso <= (c.maxAtrasoDias ?? LIMITE_DIAS[v.periodicidad] ?? 130))) { motivos.push(`${v.idVariable} «${v.descripcion}» (desactualizada: último dato ${v.ultFechaInformada})`); continue; }
        try {
          const filas = await bajar(v);
          if (filas.length < (c.minPuntos ?? 6)) { motivos.push(`${v.idVariable} (solo ${filas.length} datos)`); continue; }
          const r = await guardarSerie({ clave: c.clave, id: `bcra_${v.idVariable}`, titulo: v.descripcion, fuenteTexto: "Banco Central de la República Argentina (BCRA)", origen: "bcra", unidadApi: v.unidadExpresion ?? "", frecOriginal: FREC[v.periodicidad] ?? "mes", filas });
          console.log(`✔ ${c.clave} ← BCRA ${v.idVariable} «${v.descripcion}» [${v.unidadExpresion}] ${r.n} datos, último ${r.ultima}`);
          hecho = true; break;
        } catch (e) { motivos.push(`${v.idVariable} (error: ${e.message})`); }
        await dormir(300);
      }
      if (!hecho) {
        console.log(`⚠ ${c.clave}: el BCRA no tiene una variable que coincida${c.buscar ? "; se probará con datos.gob.ar" : ""}.`);
        for (const m of motivos.slice(0, 6)) console.log(`     descartada: ${m}`);
        if (!cand.length) console.log(`     ninguna de las ${cat.length} variables coincide con «${b.buscar}».`);
      }
      await dormir(300);
    }
  }
} catch (e) {
  console.log(`⚠ No se pudo consultar la API del BCRA: ${e.message}`);
}
