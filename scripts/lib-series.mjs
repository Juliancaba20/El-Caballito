// Convierte las series guardadas en data/series/ en vistas para el sitio, y calcula vistas derivadas
// (por ejemplo, el dólar comparado con la inflación).
import { existsSync, readFileSync } from "node:fs";

const fmtU = (v, u) => {
  const n = (d) => v.toLocaleString("es-AR", { maximumFractionDigits: d });
  return { "%": `${n(1)}%`, $: `$${n(Math.abs(v) < 100 ? 2 : 0)}`, usd: `US$ ${n(0)} M`, pesosM: Math.abs(v) >= 1e6 ? `$${(v / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} billones` : `$${n(0)} M`, millones: `${n(1)} millones`, num: n(Math.abs(v) < 100 ? 2 : 0), usd1: `US$ ${n(0)}` }[u] ?? n(2);
};
const sust = (t, ultimo, unidad, apiUnidad = "") =>
  t.replaceAll("{x}", ultimo.x).replaceAll("{v}", fmtU(ultimo.y, unidad)).replaceAll("{u}", apiUnidad.toLowerCase() || "unidades");
const leer = (ruta) => { try { return JSON.parse(readFileSync(ruta, "utf8")); } catch { return null; } };
const r2 = (v) => Math.round(v * 100) / 100;
const dec = (v, d = 1) => Math.abs(v).toLocaleString("es-AR", { maximumFractionDigits: d });

export function configSeries() { return leer("config/series.json") ?? []; }
export const IDS_DERIVADAS = ["dolar_vs_inflacion", "dolar_vs_inflacion_mensual", "brecha_cambiaria", "dolar_y_bandas", "rem_vs_inflacion", "badlar_vs_inflacion", "salario_vs_canasta"];
export const configMundo = () => leer("config/mundo.json") ?? [];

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
    const fuente = d.fuenteTexto ?? `${d.fuente || "datos.gob.ar"} · Datos Argentina (datos.gob.ar)`;
    const oculta = !!c.soloDerivada;
    vistas.push({
      id: c.clave, seccion: c.seccion, destacado: !!c.destacado && !diario && !c.soloDerivada, titulo: c.titulo, grafico: sust(c.grafico, ultimo, unidad, d.unidadApi), unidad, tipo: "lineas", frec: d.frec ?? "mes",
      fuente, oculta, ultimoDato: d.ultima, series: [{ nombre: c.titulo, puntos }], frase: sust(c.frase, ultimo, unidad, d.unidadApi),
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
        id: `${c.clave}_diario`, seccion: c.seccion, destacado: !!c.destacado && !c.soloDerivada, titulo: c.tituloDiario ?? `${c.titulo}, día a día`,
        grafico: sust(c.graficoDiario ?? `${c.titulo}, valor diario, en función del tiempo`, ult, unidad, d.unidadApi), unidad, tipo: "lineas", frec: "dia", fuente, oculta, ultimoDato: ult.f,
        series: [{ nombre: c.titulo, puntos: dp.map(({ x, y }) => ({ x, y })) }],
        frase: sust(c.fraseDiario ?? c.frase, ult, unidad, d.unidadApi) + ` ${n.sujeto[0].toUpperCase()}${n.sujeto.slice(1)} ${verbo(cambio)}${cambio === 0 ? "" : ` ${fmtCambio(cambio)}`} respecto del día anterior (${ant.x})${c30 === null ? "." : `, y ${verbo(c30)}${c30 === 0 ? "" : ` ${fmtCambio(c30)}`} en los últimos 30 días.`}`,
      });
      const var_ = dp.slice(1).map((p, i) => ({ x: p.x, y: r2(c.variacion === "absoluta" ? p.y - dp[i].y : ((p.y / dp[i].y) - 1) * 100) }));
      vistas.push({
        id: `${c.clave}_variacion_diaria`, seccion: c.seccion, titulo: c.tituloVariacion ?? `Variación diaria: ${c.titulo}`,
        grafico: c.graficoVariacion ?? `Variación diaria de ${c.titulo.toLowerCase()} en función del tiempo`, unidad: c.variacion === "absoluta" ? unidad : "%", tipo: "lineas", frec: "dia", fuente, oculta, ultimoDato: ult.f,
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
  // --- dólar dentro de las bandas cambiarias (todas del BCRA, en un mismo gráfico) ---
  // Los límites de la banda se publican solo cuando cambian: cada día se usa el último valor vigente.
  const dd = por.dolar_oficial_diario, Dp = leer("data/series/dolar_oficial_diario.json")?.puntos, Sp = leer("data/series/banda_superior_diario.json")?.puntos, Ip = leer("data/series/banda_inferior_diario.json")?.puntos;
  if (dd && Dp && Sp && Ip) {
    const vigente = (pts) => { const o = [...pts].sort((x, y) => x.f.localeCompare(y.f)); let j = -1; return (f) => { while (j + 1 < o.length && o[j + 1].f <= f) j++; return j >= 0 ? o[j].y : undefined; }; };
    const techoEn = vigente(Sp), pisoEn = vigente(Ip);
    const filas = Dp.map((p) => ({ x: p.x, a: p.y, t: techoEn(p.f), i: pisoEn(p.f) })).filter((p) => p.t !== undefined && p.i !== undefined);
    if (filas.length > 30) {
      const u = filas[filas.length - 1];
      salida.push({ id: "dolar_y_bandas", seccion: "dolar-y-reservas", destacado: false, titulo: "Dólar y bandas cambiarias", grafico: "Dólar oficial y límites superior e inferior de la banda cambiaria del BCRA, en pesos por dólar, en función del tiempo",
        unidad: "$", tipo: "lineas", frec: "dia", fuente: "Banco Central de la República Argentina (BCRA)", ultimoDato: dd.ultimoDato,
        series: [{ nombre: "Dólar oficial", puntos: filas.map((p) => ({ x: p.x, y: p.a })) }, { nombre: "Techo de la banda", puntos: filas.map((p) => ({ x: p.x, y: p.t })) }, { nombre: "Piso de la banda", puntos: filas.map((p) => ({ x: p.x, y: p.i })) }],
        frase: `En ${u.x}, el dólar oficial cerró a ${fmtU(u.a, "$")}, dentro de una banda de ${fmtU(u.i, "$")} a ${fmtU(u.t, "$")}: le faltaba ${dec((u.t / u.a - 1) * 100)}% para llegar al techo y estaba ${dec((u.a / u.i - 1) * 100)}% por encima del piso.` });
    }
  }
  // --- inflación esperada por el mercado (BCRA) contra inflación real (INDEC) ---
  const rem = por.rem_inflacion;
  if (rem && ia) armar("rem_vs_inflacion", "Inflación esperada e inflación real", "Inflación esperada a 12 meses por los analistas (REM del BCRA) e inflación de los últimos 12 meses (INDEC), en función del tiempo",
    "Inflación esperada a 12 meses (REM)", mapa(rem), "Inflación de los últimos 12 meses (INDEC)", mapa(ia),
    (x, a, b) => `En ${x}, los analistas esperaban ${dec(a)}% de inflación para los 12 meses siguientes, mientras que en los 12 meses anteriores la inflación había sido de ${dec(b)}%.`, "BCRA e INDEC");
  // --- tasa de interés contra inflación ---
  const bad = por.tasa_badlar;
  if (bad && ia) armar("badlar_vs_inflacion", "Tasa de interés e inflación", "Tasa BADLAR de bancos privados (% nominal anual) e inflación de los últimos 12 meses, en función del tiempo",
    "Tasa BADLAR (anual)", mapa(bad), "Inflación de los últimos 12 meses", mapa(ia),
    (x, a, b) => `En ${x}, la tasa BADLAR era de ${dec(a)}% anual y la inflación de los últimos 12 meses fue de ${dec(b)}%: la tasa ${a >= b ? "superaba" : "no llegaba a"} la inflación.`, "BCRA e INDEC");
  // --- salario mínimo contra canasta básica (familia tipo: 3,09 adultos equivalentes) ---
  const smvm = por.salario_minimo, can = por.canastas;
  if (smvm && can) {
    const S = mapa(smvm), CBT = mapa({ series: [can.series[0]] }), comunes = [...CBT.keys()].filter((x) => S.has(x));
    if (comunes.length >= 12) {
      const ult = comunes[comunes.length - 1], fam = (x) => r2(CBT.get(x) * 3.09);
      salida.push({ id: "salario_vs_canasta", seccion: "trabajo-y-pobreza", titulo: "Salario mínimo y canasta básica",
        grafico: "Salario mínimo, vital y móvil y canasta básica total de una familia tipo (3,09 adultos equivalentes, INDEC), en pesos por mes, en función del tiempo",
        unidad: "$", tipo: "lineas", frec: "mes", fuente: "Ministerio de Capital Humano (datos.gob.ar) e INDEC", ultimoDato: smvm.ultimoDato,
        series: [{ nombre: "Salario mínimo, vital y móvil", puntos: comunes.map((x) => ({ x, y: S.get(x) })) }, { nombre: "Canasta básica total (familia tipo)", puntos: comunes.map((x) => ({ x, y: fam(x) })) }],
        frase: `En ${ult}, el salario mínimo (${fmtU(S.get(ult), "$")}) cubría el ${dec((S.get(ult) / fam(ult)) * 100)}% de la canasta básica total de una familia tipo (${fmtU(fam(ult), "$")}).` });
    }
  }
  return salida;
}

const PAIS = { ARG: "Argentina", BRA: "Brasil", CHL: "Chile", MEX: "México", URY: "Uruguay", COL: "Colombia", PER: "Perú" };

// Comparaciones internacionales: Banco Mundial (historia) y FMI (proyecciones y datos propios).
export function vistasDeMundo() {
  const vistas = [], anioActual = new Date().getFullYear();
  for (const c of configMundo()) {
    const d = leer(`data/mundo/${c.clave}.json`);
    if (!d) continue;
    const series = [];
    let ultimoWB = null;
    for (const p of c.paises) {
      const base = c.wb ? d.wb?.[p] : d.imf?.[p]?.filter((q) => q.a >= (c.desde ?? 2000));
      if (!base?.length) continue;
      series.push({ nombre: PAIS[p] ?? p, puntos: base.map((q) => ({ x: String(q.a), y: q.y })), pais: p });
      if (p === "ARG") ultimoWB = base[base.length - 1];
    }
    if (c.wb && c.imf && ultimoWB && d.imf?.ARG) { // proyección del FMI para la Argentina, unida al último dato histórico
      const proy = d.imf.ARG.filter((q) => q.a > ultimoWB.a && q.a <= anioActual + 5);
      if (proy.length) series.push({ nombre: "Argentina (proyección del FMI)", puntos: [{ x: String(ultimoWB.a), y: ultimoWB.y }, ...proy.map((q) => ({ x: String(q.a), y: q.y }))], pais: "PROY" });
    }
    if (series.length < 2) continue;
    const anios = [...new Set(series.flatMap((s) => s.puntos.map((q) => Number(q.x))))].sort((a, b) => a - b);
    const xs = anios.map(String);
    const comunes = anios.filter((a) => c.paises.every((p) => series.find((s) => s.pais === p)?.puntos.some((q) => q.x === String(a))) && a <= anioActual - 1 && (!c.wb || a <= (ultimoWB?.a ?? a)));
    const a = comunes[comunes.length - 1] ?? anios[anios.length - 1];
    const valor = (p) => { const q = series.find((s) => s.pais === p)?.puntos.find((q) => q.x === String(a)); return q ? fmtU(q.y, c.unidad) : "sin dato"; };
    const frase = c.frase.replaceAll("{a}", String(a)).replace(/\{([A-Z]{3})\}/g, (_, p) => valor(p));
    vistas.push({ id: c.clave, seccion: "argentina-en-el-mundo", titulo: c.titulo, grafico: c.grafico, frase, unidad: c.unidad, tipo: "lineas", frec: "año", xs,
      fuente: c.wb ? `Banco Mundial${c.imf ? " y Fondo Monetario Internacional (World Economic Outlook)" : ""}` : "Fondo Monetario Internacional (World Economic Outlook)", series: series.map(({ nombre, puntos }) => ({ nombre, puntos })) });
  }
  return vistas;
}
