// Convierte las series guardadas en data/series/ en vistas para el sitio, y calcula vistas derivadas
// (por ejemplo, el dólar comparado con la inflación).
import { readFileSync } from "node:fs";

const fmtU = (v, u) => {
  const n = (d) => v.toLocaleString("es-AR", { maximumFractionDigits: d });
  return { "%": `${n(1)}%`, $: `$${n(Math.abs(v) < 100 ? 2 : 0)}`, usd: `US$ ${n(0)} M`, pesosM: Math.abs(v) >= 1e6 ? `$${(v / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} billones` : `$${n(0)} M`, millones: `${n(1)} millones`, num: n(Math.abs(v) < 100 ? 2 : 0) }[u] ?? n(2);
};
const sust = (t, ultimo, unidad, apiUnidad = "") =>
  t.replaceAll("{x}", ultimo.x).replaceAll("{v}", fmtU(ultimo.y, unidad)).replaceAll("{u}", apiUnidad.toLowerCase() || "unidades");
const leer = (ruta) => { try { return JSON.parse(readFileSync(ruta, "utf8")); } catch { return null; } };
const r2 = (v) => Math.round(v * 100) / 100;
const dec = (v, d = 1) => Math.abs(v).toLocaleString("es-AR", { maximumFractionDigits: d });

export function configSeries() { return leer("config/series.json") ?? []; }
export const IDS_DERIVADAS = ["dolar_vs_inflacion", "dolar_vs_inflacion_mensual", "brecha_cambiaria"];

export function vistasDeSeries() {
  const vistas = [];
  for (const c of configSeries()) {
    const d = leer(`data/series/${c.clave}.json`);
    if (!d?.puntos?.length) continue;
    let k = c.escala ?? 1, unidad = c.unidad;
    if (c.unidadAuto) { // la unidad se deduce de la que declara la API
      const a = d.unidadApi ?? "";
      if (/pesos/i.test(a)) { unidad = "pesosM"; k = /miles de millones/i.test(a) ? 1000 : /miles de pesos/i.test(a) ? 0.001 : 1; }
      else if (/d[oó]lar|usd|u\$s/i.test(a)) { unidad = "usd"; k = /miles de millones/i.test(a) ? 1000 : /miles de/i.test(a) ? 0.001 : 1; }
    }
    const escalar = (ps) => ps.map((p) => ({ ...p, y: r2(p.y * k) }));
    const puntos = escalar(d.puntos).map(({ x, y }) => ({ x, y }));
    const ultimo = puntos[puntos.length - 1];
    const diario = c.diario ? leer(`data/series/${c.clave}_diario.json`) : null;
    const fuente = `${d.fuente || "datos.gob.ar"} · Datos Argentina (datos.gob.ar)`;
    vistas.push({
      id: c.clave, seccion: c.seccion, destacado: !!c.destacado && !diario, titulo: c.titulo, grafico: sust(c.grafico, ultimo, unidad, d.unidadApi), unidad, tipo: "lineas", frec: d.frec ?? "mes",
      fuente, series: [{ nombre: c.titulo, puntos }], frase: sust(c.frase, ultimo, unidad, d.unidadApi),
    });

    if (diario?.puntos?.length > 30) { // la serie día a día y su variación diaria
      const dp = escalar(diario.puntos);
      const n = c.nombreDiario ?? { sujeto: c.titulo, sube: "subió", baja: "bajó" };
      const ult = dp[dp.length - 1], ant = dp[dp.length - 2];
      const cambio = c.variacion === "absoluta" ? ult.y - ant.y : ((ult.y / ant.y) - 1) * 100;
      const verbo = (v) => (v > 0 ? n.sube : v < 0 ? n.baja : "no varió");
      const fmtCambio = (v) => (c.variacion === "absoluta" ? fmtU(Math.abs(v), unidad) + (c.sufijoCambio ?? "") : `${dec(v, 2)}%`);
      const hace30 = (() => { const lim = new Date(Date.parse(ult.f) - 30 * 86400000).toISOString().slice(0, 10); const ps = dp.filter((p) => p.f <= lim); return ps[ps.length - 1]; })();
      const c30 = hace30 ? (c.variacion === "absoluta" ? ult.y - hace30.y : ((ult.y / hace30.y) - 1) * 100) : null;
      vistas.push({
        id: `${c.clave}_diario`, seccion: c.seccion, destacado: !!c.destacado, titulo: c.tituloDiario ?? `${c.titulo}, día a día`,
        grafico: sust(c.graficoDiario ?? `${c.titulo}, valor diario, en función del tiempo`, ult, unidad, d.unidadApi), unidad, tipo: "lineas", frec: "dia", fuente,
        series: [{ nombre: c.titulo, puntos: dp.map(({ x, y }) => ({ x, y })) }],
        frase: sust(c.fraseDiario ?? c.frase, ult, unidad, d.unidadApi) + ` ${n.sujeto[0].toUpperCase()}${n.sujeto.slice(1)} ${verbo(cambio)}${cambio === 0 ? "" : ` ${fmtCambio(cambio)}`} respecto del día anterior (${ant.x})${c30 === null ? "." : `, y ${verbo(c30)}${c30 === 0 ? "" : ` ${fmtCambio(c30)}`} en los últimos 30 días.`}`,
      });
      const var_ = dp.slice(1).map((p, i) => ({ x: p.x, y: r2(c.variacion === "absoluta" ? p.y - dp[i].y : ((p.y / dp[i].y) - 1) * 100) }));
      vistas.push({
        id: `${c.clave}_variacion_diaria`, seccion: c.seccion, titulo: c.tituloVariacion ?? `Variación diaria: ${c.titulo}`,
        grafico: c.graficoVariacion ?? `Variación diaria de ${c.titulo.toLowerCase()} en función del tiempo`, unidad: c.variacion === "absoluta" ? unidad : "%", tipo: "lineas", frec: "dia", fuente,
        series: [{ nombre: "Variación respecto del día anterior", puntos: var_ }],
        frase: `En ${ult.x}, ${n.sujeto} ${verbo(cambio)}${cambio === 0 ? "" : ` ${fmtCambio(cambio)}`} respecto del día anterior.`,
      });
    }
  }
  return vistas;
}

// Vistas que combinan dos fuentes. Reciben todas las vistas ya armadas.
export function vistasDerivadas(todas) {
  const por = Object.fromEntries(todas.map((v) => [v.id, v]));
  const salida = [];
  const mapa = (v) => new Map(v.series[0].puntos.map((p) => [p.x, p.y]));
  const labels = (v) => v.series[0].puntos.map((p) => p.x);
  const cambioEn = (v, meses) => { // variación porcentual de una serie mensual contra `meses` atrás
    const ps = v.series[0].puntos, m = new Map();
    for (let i = meses; i < ps.length; i++) m.set(ps[i].x, r2(((ps[i].y / ps[i - meses].y) - 1) * 100));
    return m;
  };
  const armar = (id, titulo, grafico, nombreA, A, nombreB, B, frase, fuente) => {
    const comunes = [...A.keys()].filter((x) => B.has(x));
    if (comunes.length < 12) return;
    const ult = comunes[comunes.length - 1];
    salida.push({ id, seccion: "dolar-y-reservas", titulo, grafico, unidad: "%", tipo: "lineas", frec: "mes", fuente,
      series: [{ nombre: nombreA, puntos: comunes.map((x) => ({ x, y: A.get(x) })) }, { nombre: nombreB, puntos: comunes.map((x) => ({ x, y: B.get(x) })) }],
      frase: frase(ult, A.get(ult), B.get(ult)) });
  };
  const dolar = por.dolar_oficial, ia = por.ipc_anual, im = por.ipc_mensual;
  if (dolar && ia) armar("dolar_vs_inflacion", "Dólar oficial e inflación", "Variación en 12 meses del dólar oficial y de los precios al consumidor, en función del tiempo",
    "Dólar oficial", cambioEn(dolar, 12), "Inflación (precios al consumidor)", mapa(ia),
    (x, a, b) => `En ${x}, en 12 meses el dólar oficial ${a >= 0 ? "subió" : "bajó"} ${dec(a)}% y los precios subieron ${dec(b)}%: el dólar ${a < b ? "subió menos" : "subió más"} que los precios.`, "BCRA e INDEC");
  if (dolar && im) armar("dolar_vs_inflacion_mensual", "Dólar oficial e inflación, mes a mes", "Variación mensual del dólar oficial y de los precios al consumidor, en función del tiempo",
    "Dólar oficial", cambioEn(dolar, 1), "Inflación (precios al consumidor)", mapa(im),
    (x, a, b) => `En ${x}, el dólar oficial ${a >= 0 ? "subió" : "bajó"} ${dec(a)}% y los precios subieron ${dec(b)}% respecto del mes anterior.`, "BCRA e INDEC");
  const blue = por.dolar_blue;
  if (dolar && blue) {
    const a = mapa(dolar), b = mapa(blue), brecha = new Map();
    for (const x of labels(blue)) if (a.has(x)) brecha.set(x, r2(((b.get(x) / a.get(x)) - 1) * 100));
    const ref = new Map([...brecha.keys()].map((x) => [x, 0]));
    armar("brecha_cambiaria", "Brecha cambiaria", "Diferencia porcentual entre el dólar blue y el dólar oficial, en función del tiempo", "Brecha (dólar blue contra oficial)", brecha, "Sin brecha", ref,
      (x, v) => `En ${x}, el dólar blue costaba ${dec(v)}% ${v >= 0 ? "más" : "menos"} que el oficial.`, "BCRA y datos.gob.ar");
  }
  return salida;
}
