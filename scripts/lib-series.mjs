// Convierte las series guardadas en data/series/ en vistas para el sitio.
import { readFileSync } from "node:fs";

const fmtU = (v, u) => {
  const n = (d) => v.toLocaleString("es-AR", { maximumFractionDigits: d });
  return { "%": `${n(1)}%`, $: `$${n(Math.abs(v) < 100 ? 2 : 0)}`, usd: `US$ ${n(0)} M`, pesosM: Math.abs(v) >= 1e6 ? `$${(v / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} billones` : `$${n(0)} M`, millones: `${n(1)} millones`, num: n(Math.abs(v) < 100 ? 2 : 0) }[u] ?? n(2);
};

export function configSeries() {
  try { return JSON.parse(readFileSync("config/series.json", "utf8")); } catch { return []; }
}

export function vistasDeSeries() {
  const vistas = [];
  for (const c of configSeries()) {
    let d;
    try { d = JSON.parse(readFileSync(`data/series/${c.clave}.json`, "utf8")); } catch { continue; }
    if (!d.puntos?.length) continue;
    let k = c.escala ?? 1, unidad = c.unidad;
    if (c.unidadAuto) { // la unidad se deduce de la que declara la API
      const a = d.unidadApi ?? "";
      if (/pesos/i.test(a)) { unidad = "pesosM"; k = /miles de millones/i.test(a) ? 1000 : /miles de pesos/i.test(a) ? 0.001 : 1; }
      else if (/d[oó]lar|usd|u\$s/i.test(a)) { unidad = "usd"; k = /miles de millones/i.test(a) ? 1000 : /miles de/i.test(a) ? 0.001 : 1; }
    }
    const puntos = d.puntos.map((p) => ({ x: p.x, y: Math.round(p.y * k * 100) / 100 }));
    const ultimo = puntos[puntos.length - 1];
    vistas.push({
      id: c.clave, seccion: c.seccion, destacado: !!c.destacado, titulo: c.titulo, grafico: c.grafico, unidad, tipo: "lineas", frec: d.frec ?? "mes",
      fuente: `${d.fuente || "datos.gob.ar"} · Datos Argentina (datos.gob.ar)`,
      series: [{ nombre: c.titulo, puntos }],
      frase: c.frase.replace("{x}", ultimo.x).replace("{v}", fmtU(ultimo.y, unidad)),
    });
  }
  return vistas;
}
