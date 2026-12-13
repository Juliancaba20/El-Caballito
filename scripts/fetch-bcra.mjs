// Descarga variables del Banco Central (API Estadísticas Monetarias v4.0, sin clave) para las series de config/series.json
// que tienen un bloque "bcra". Se actualiza a diario. Nunca interrumpe el resto del proceso.
import { readFile, unlink } from "node:fs/promises";
import { HOY, dormir, iso, pedirJSON, guardarSerie } from "./lib-http.mjs";

const BASE = process.env.BCRA_BASE ?? "https://api.bcra.gob.ar/estadisticas/v4.0";
const BASE_CAMB = process.env.BCRA_CAMBIARIAS_BASE ?? "https://api.bcra.gob.ar/estadisticascambiarias/v1.0";
const LIMITE_DIAS = { D: 20, M: 130, T: 320, Q: 320 }; // atraso máximo aceptable del último dato, según periodicidad
const FREC = { D: "dia", M: "mes", T: "trimestre", Q: "trimestre" };

// Lee todas las páginas de una consulta al catálogo. Devuelve las variables y la cantidad que informa la API.
async function paginar(filtros = {}) {
  const out = [];
  let informadas = null;
  for (let offset = 0; offset < 10000; offset += 1000) {
    const j = await pedirJSON(`${BASE}/monetarias?${new URLSearchParams({ ...filtros, limit: "1000", offset: String(offset) })}`);
    const r = j.results ?? [];
    out.push(...r);
    informadas ??= j.metadata?.resultset?.count ?? null;
    if (r.length < 1000 || out.length >= (informadas ?? Infinity)) break;
    await dormir(250);
  }
  return { out, informadas };
}

// La API entrega como máximo ~3000 variables por consulta aunque informe más: si faltan, se completa consultando por periodicidad y por categoría.
async function catalogo() {
  const { out, informadas } = await paginar();
  const mapa = new Map(out.map((v) => [v.idVariable, v]));
  if (informadas && mapa.size < informadas) {
    const grupos = (campo) => [...new Set(out.map((v) => v[campo]).filter(Boolean))];
    for (const campo of ["periodicidad", "categoria"]) {
      for (const valor of grupos(campo)) {
        if (mapa.size >= informadas) break;
        try { (await paginar({ [campo]: valor })).out.forEach((v) => mapa.set(v.idVariable, v)); } catch { /* se sigue con lo que haya */ }
        await dormir(250);
      }
    }
  }
  console.log(`BCRA: ${mapa.size} variables leídas (la API informa ${informadas ?? "?"}).`);
  return [...mapa.values()];
}

// Cotización diaria de una divisa publicada por el BCRA (API Estadísticas Cambiarias v1.0). Para el dólar: pesos por dólar.
async function bajarCambiaria(moneda, desde = "2010-01-01") {
  const filas = [];
  for (let offset = 0; offset < 20000; offset += 900) {
    const j = await pedirJSON(`${BASE_CAMB}/Cotizaciones/${moneda}?${new URLSearchParams({ fechadesde: desde, fechahasta: iso(HOY), limit: "900", offset: String(offset) })}`);
    const res = Array.isArray(j.results) ? j.results : [];
    for (const r of res) {
      const d = (r.detalle ?? []).find((x) => x.codigoMoneda === moneda) ?? r.detalle?.[0];
      const y = Number(d?.tipoCotizacion);
      if (d && Number.isFinite(y) && y > 0) filas.push({ f: String(r.fecha).slice(0, 10), y });
    }
    if (res.length < 900) break;
    await dormir(300);
  }
  return [...new Map(filas.map((p) => [p.f, p])).values()].sort((a, b) => a.f.localeCompare(b.f));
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

const sinTildes = (t) => String(t).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

try {
  const config = JSON.parse(await readFile("config/series.json", "utf8")).filter((c) => c.bcra || c.bcraCambiaria);
  let cat = null;
  for (const c of config) {
    // 1) Cotizaciones de divisas del BCRA (dólar oficial día a día)
    if (c.bcraCambiaria) {
      try {
        const filas = await bajarCambiaria(c.bcraCambiaria.moneda, c.bcraCambiaria.desde);
        if (filas.length < 100) throw new Error(`solo ${filas.length} datos`);
        const r = await guardarSerie({ clave: c.clave, id: `bcra_cotizaciones_${c.bcraCambiaria.moneda}`, titulo: c.titulo, fuenteTexto: "Banco Central de la República Argentina (BCRA), cotizaciones de divisas", origen: "bcra", unidadApi: "Pesos por dólar", frecOriginal: "dia", filas });
        console.log(`✔ ${c.clave} ← BCRA Cotizaciones ${c.bcraCambiaria.moneda} ${r.n} meses, último dato ${r.ultima}`);
        continue;
      } catch (e) { console.log(`⚠ ${c.clave}: cotizaciones del BCRA no disponibles (${e.message})${c.bcra ? "; se prueba con las variables monetarias" : ""}.`); }
    }
    if (!c.bcra) continue;
    // 2) Variables monetarias (API v4.0)
    cat ??= await catalogo();
    const b = c.bcra, re = new RegExp(b.buscar, "i"), ex = b.excluir && new RegExp(b.excluir, "i"), un = b.unidad && new RegExp(b.unidad, "i"), pref = b.preferir && new RegExp(b.preferir, "i");
    const cand = cat.filter((v) => re.test(v.descripcion) && !(ex && ex.test(v.descripcion)) && (!b.periodicidad || v.periodicidad === b.periodicidad) && (!un || un.test(v.unidadExpresion ?? "")))
      .sort((x, y) => (y.idVariable === b.id) - (x.idVariable === b.id) || (pref ? pref.test(y.descripcion) - pref.test(x.descripcion) : 0) || String(y.ultFechaInformada).localeCompare(String(x.ultFechaInformada)));
    const motivos = [];
    let hecho = false;
    for (const v of cand) {
      const atraso = (HOY - Date.parse(v.ultFechaInformada)) / 86400000;
      if (!(atraso <= (c.maxAtrasoDias ?? LIMITE_DIAS[v.periodicidad] ?? 130))) { motivos.push(`${v.idVariable} «${v.descripcion}» (desactualizada: último dato ${v.ultFechaInformada})`); continue; }
      try {
        const filas = await bajar(v);
        if (filas.length < (c.minPuntos ?? 6)) { motivos.push(`${v.idVariable} (solo ${filas.length} datos)`); continue; }
        const r = await guardarSerie({ clave: c.clave, id: `bcra_${v.idVariable}`, titulo: v.descripcion, fuenteTexto: "Banco Central de la República Argentina (BCRA)", origen: "bcra", unidadApi: v.unidadExpresion ?? "", frecOriginal: FREC[v.periodicidad] ?? "mes", filas });
        const otras = cand.filter((x) => x !== v).slice(0, 2).map((x) => `${x.idVariable} «${x.descripcion}»`);
        console.log(`✔ ${c.clave} ← BCRA ${v.idVariable} «${v.descripcion}» [${v.unidadExpresion}] ${r.n} datos, último ${r.ultima}${otras.length ? `\n     (también coincidían: ${otras.join("; ")})` : ""}`);
        hecho = true; break;
      } catch (e) { motivos.push(`${v.idVariable} (error: ${e.message})`); }
      await dormir(300);
    }
    if (!hecho) {
      // Si antes se había guardado algo del BCRA para esta serie, ya no es confiable: se retira para no publicar un dato viejo o equivocado.
      for (const f of [`data/series/${c.clave}.json`, `data/series/${c.clave}_diario.json`]) {
        const previo = JSON.parse(await readFile(f, "utf8").catch(() => "null"));
        if (previo && (previo.origen === "bcra" || f.endsWith("_diario.json"))) await unlink(f).catch(() => {});
      }
      console.log(`⚠ ${c.clave}: el BCRA no tiene una variable que coincida${c.buscar ? "; se probará con datos.gob.ar" : ""}.`);
      for (const m of motivos.slice(0, 6)) console.log(`     descartada: ${m}`);
      if (!cand.length) { // ayuda para ajustar: variables con palabras parecidas
        const palabras = [...new Set(sinTildes(b.pista ?? b.buscar).split(/[^a-z0-9]+/).filter((w) => w.length >= 5))];
        const parecidas = cat.filter((v) => palabras.some((w) => sinTildes(v.descripcion).includes(w))).sort((x, y) => String(y.ultFechaInformada).localeCompare(String(x.ultFechaInformada))).slice(0, 8);
        console.log(`     ninguna variable coincide con «${b.buscar}». Parecidas: ${parecidas.length ? "" : "ninguna"}`);
        for (const v of parecidas) console.log(`       ${v.idVariable} «${v.descripcion}» [${v.unidadExpresion}] ${v.periodicidad}, último ${v.ultFechaInformada}`);
      }
    }
    await dormir(300);
  }
} catch (e) {
  console.log(`⚠ No se pudo consultar la API del BCRA: ${e.message}`);
}
