// Convierte los datos completos (data/raw) en "vistas" simples y explicadas -> data/vistas.json
import { createReadStream, writeFileSync } from "node:fs";
import { vistasDeSeries, vistasDerivadas, vistasDeMundo } from "./lib-series.mjs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";

async function* filas(t) {
  const rl = createInterface({ input: createReadStream(`data/raw/${t}.ndjson.gz`).pipe(createGunzip()), crlfDelay: Infinity });
  for await (const l of rl) if (l) yield JSON.parse(l);
}
async function cargar(t, filtro = () => true) {
  const out = [];
  for await (const r of filas(t)) if (filtro(r)) out.push(r);
  return out;
}

const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const mes = (a, m) => ({ orden: a * 100 + m, x: `${MES[m - 1]} ${a}` });
const trim = (a, t) => ({ orden: a * 10 + t, x: `${t}.º trim. ${a}` });
const sem = (a, s) => ({ orden: a * 10 + s, x: `${s}.º sem. ${a}` });
const num = (v) => typeof v === "number" && Number.isFinite(v);
const f = (n, d = 1) => n.toLocaleString("es-AR", { maximumFractionDigits: d });

function serie(nombre, rows, per, val) {
  const m = new Map();
  for (const r of rows) {
    const v = val(r);
    if (!num(v)) continue;
    const p = per(r);
    m.set(p.orden, { x: p.x, y: Math.round(v * 100) / 100, prov: /provisorio/i.test(r.observaciones ?? "") });
  }
  return { nombre, puntos: [...m.entries()].sort((a, b) => a[0] - b[0]).map(([, p]) => p) };
}
const ult = (s) => s.puntos[s.puntos.length - 1];
const vistas = [];
const agregar = (v) => {
  const vacias = (v.series ?? []).filter((s) => !s.puntos.length).length + (v.barras && !v.barras.length ? 1 : 0);
  if (vacias) return console.warn(`⚠ Vista sin datos, omitida: ${v.id}`);
  vistas.push(v);
};
const top = (mapa, n) => [...mapa.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

// ---------- PRECIOS ----------
const ipc = await cargar("ipc_nacional", (r) => r.nivel === "Nivel General" && r.region === "Nacional");
const ipcM = serie("Inflación mensual", ipc.filter((r) => r.tipo_de_indicador === "v_m"), (r) => mes(r.anio, r.mes), (r) => r.valor);
const ipcA = serie("Inflación en 12 meses", ipc.filter((r) => r.tipo_de_indicador === "v_ia"), (r) => mes(r.anio, r.mes), (r) => r.valor);
agregar({ id: "ipc_mensual", seccion: "precios", destacado: true, titulo: "¿Cuánto subieron los precios este mes?", unidad: "%", tipo: "lineas", series: [ipcM],
  frase: () => `En ${ult(ipcM).x}, los precios subieron ${f(ult(ipcM).y)}% respecto del mes anterior.`,
  lectura: "Cada punto es un mes. Cuanto más alto está, más subieron los precios ese mes. Es la inflación mensual del total del país." });
agregar({ id: "ipc_anual", seccion: "precios", titulo: "¿Cuánto subieron los precios en un año?", unidad: "%", tipo: "lineas", series: [ipcA],
  frase: () => `En ${ult(ipcA).x}, los precios eran ${f(ult(ipcA).y)}% más altos que doce meses antes.`,
  lectura: "Compara cada mes con el mismo mes del año anterior. Es la forma más usada para decir «la inflación del último año»." });

const cb = await cargar("valorizacion_canastas_cba_cbt", (r) => r.nivel === "Adulto equivalente" && ["CBA", "CBT"].includes(r.codigo) && r.tipo_de_indicador === r.codigo);
const cba = serie("Para no ser indigente (comida básica)", cb.filter((r) => r.codigo === "CBA"), (r) => mes(r.anio, r.mes), (r) => r.valor);
const cbt = serie("Para no ser pobre (comida y otros gastos)", cb.filter((r) => r.codigo === "CBT"), (r) => mes(r.anio, r.mes), (r) => r.valor);
agregar({ id: "canastas", seccion: "precios", titulo: "¿Cuánta plata necesita una persona por mes?", unidad: "$", tipo: "lineas", series: [cbt, cba],
  frase: () => `En ${ult(cbt).x}, un adulto necesitó $${f(ult(cbt).y, 0)} por mes para no ser pobre y $${f(ult(cba).y, 0)} para no ser indigente.`,
  lectura: "Son las líneas que el INDEC usa para medir pobreza e indigencia. Si el ingreso de una persona está por debajo de la línea, se la cuenta como pobre o indigente." });

const cr = await cargar("canasta-crianza");
const crS = (n, c) => serie(n, cr, (r) => mes(r.anio, r.Mes), (r) => r[c]);
const cr1 = crS("Menos de 1 año", "tot_men1"), cr2 = crS("1 a 3 años", "tot_1a3"), cr3 = crS("4 a 5 años", "tot_4a5"), cr4 = crS("6 a 12 años", "tot_6a12");
agregar({ id: "crianza", seccion: "precios", titulo: "¿Cuánto cuesta criar a un hijo?", unidad: "$", tipo: "lineas", series: [cr4, cr2, cr3, cr1],
  frase: () => `En ${ult(cr4).x}, criar a un niño o niña de 6 a 12 años costó $${f(ult(cr4).y, 0)} por mes; de 1 a 3 años, $${f(ult(cr2).y, 0)}.`,
  lectura: "Suma lo que cuesta alimentarlo y vestirlo, más el tiempo de cuidado (valorado en pesos). Cada línea es una edad distinta." });

// ---------- ACTIVIDAD ----------
const em = await cargar("estimador-mensual-de-actividad-economica-nivel-general", (r) => r.tipo_de_indicador_descripcion === "Var % interanual serie original");
const emS = serie("Variación contra el año anterior", em, (r) => mes(r.anio, r.mes), (r) => r.valor);
agregar({ id: "emae_anual", seccion: "actividad-economica", destacado: true, titulo: "¿Crece o cae la economía?", unidad: "%", tipo: "lineas", series: [emS],
  frase: () => `En ${ult(emS).x}, la economía ${ult(emS).y >= 0 ? "creció" : "cayó"} ${f(Math.abs(ult(emS).y))}% respecto del mismo mes del año anterior.`,
  lectura: "Mide cuánto se produjo en el país comparado con el mismo mes del año anterior. Por encima de cero, la economía creció; por debajo, cayó." });

const sec = await cargar("estimador-mensual-de-actividad-economica-sectores", (r) => r.tipo_de_indicador === "Variación porcentual interanual");
const pMax = Math.max(...sec.map((r) => r.anio * 100 + r.mes));
const pm = sec.filter((r) => r.anio * 100 + r.mes === pMax);
agregar({ id: "emae_sectores", seccion: "actividad-economica", titulo: "¿Qué sectores crecen y cuáles caen?", unidad: "%", tipo: "barras",
  barras: pm.filter((r) => num(r.valor)).map((r) => ({ nombre: r.descripcion, valor: Math.round(r.valor * 10) / 10 })).sort((a, b) => b.valor - a.valor),
  periodo: mes(Math.floor(pMax / 100), pMax % 100).x,
  frase: () => `Cambio de cada sector en ${mes(Math.floor(pMax / 100), pMax % 100).x} frente al mismo mes del año anterior.`,
  lectura: "Las barras hacia la derecha son sectores que produjeron más que hace un año; hacia la izquierda, menos." });

// ---------- COMERCIO EXTERIOR ----------
const nomen = {};
for (const r of await cargar("comercio_exterior_nomenclaturas")) (nomen[r.nombre_columna] ??= {})[r.codigo] = r.codigo_descripcion;
const bonito = (t) => (t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t);
const nom = (col, cod) => bonito(nomen[col]?.[cod] ?? cod);
const anual = (mapa, a, m, v) => { const e = (mapa[a] ??= { meses: new Set(), v: 0 }); e.meses.add(m); e.v += v; };
const exA = {}, imA = {}, exRub = {}, exPais = {}, imUso = {};
for await (const r of filas("comercio_exterior_exportacion_bienes")) if (num(r.valor_FOB)) { anual(exA, r.Anio, r.Mes, r.valor_FOB); (exRub[r.Anio] ??= new Map()).set(r.rubro_cod, (exRub[r.Anio].get(r.rubro_cod) ?? 0) + r.valor_FOB); (exPais[r.Anio] ??= new Map()).set(r.pais_cod, (exPais[r.Anio].get(r.pais_cod) ?? 0) + r.valor_FOB); }
for await (const r of filas("comercio_exterior_importacion_bienes")) if (num(r.valor_CIF)) { anual(imA, r.Anio, r.Mes, r.valor_CIF); (imUso[r.Anio] ??= new Map()).set(r.uso_economico_cod, (imUso[r.Anio].get(r.uso_economico_cod) ?? 0) + r.valor_CIF); }
const completos = Object.keys(exA).map(Number).filter((a) => exA[a].meses.size === 12 && imA[a]?.meses.size === 12).sort((a, b) => a - b);
const ya = completos[completos.length - 1];
const sA = (n, o) => ({ nombre: n, puntos: completos.map((a) => ({ x: String(a), y: Math.round(o[a].v / 1e6) })) });
const sEx = sA("Lo que vendemos (exportaciones)", exA), sIm = sA("Lo que compramos (importaciones)", imA);
const M = (n) => `US$ ${f(n / 1e6, 0)} millones`;
agregar({ id: "comercio_anual", seccion: "comercio-exterior", titulo: "¿Vendemos más de lo que compramos?", unidad: "usd", tipo: "lineas", series: [sEx, sIm],
  frase: () => `En ${ya}, Argentina vendió ${M(exA[ya].v)} y compró ${M(imA[ya].v)}: ${exA[ya].v >= imA[ya].v ? "sobraron" : "faltaron"} ${M(Math.abs(exA[ya].v - imA[ya].v))}.`,
  lectura: "Cada punto es un año completo, en millones de dólares. Si la línea de ventas está arriba, el país vendió más de lo que compró." });
const barrasDe = (mapa, col, n = 8) => top(mapa[ya], n).map(([c, v]) => ({ nombre: nom(col, c), valor: Math.round(v / 1e6) }));
agregar({ id: "export_rubros", seccion: "comercio-exterior", titulo: "¿Qué vendemos al mundo?", unidad: "usd", tipo: "barras", barras: barrasDe(exRub, "rubro_cod"), periodo: String(ya),
  frase: () => `Principales rubros exportados en ${ya}, en millones de dólares.`, lectura: "Cada barra es un tipo de producto. Cuanto más larga, más dinero ingresó por esas ventas." });
agregar({ id: "export_paises", seccion: "comercio-exterior", titulo: "¿A qué países les vendemos?", unidad: "usd", tipo: "barras", barras: barrasDe(exPais, "pais_cod"), periodo: String(ya),
  frase: () => `Principales destinos de las exportaciones en ${ya}, en millones de dólares.`, lectura: "Muestra los países que más compraron productos argentinos ese año." });
agregar({ id: "import_usos", seccion: "comercio-exterior", titulo: "¿Qué compramos al mundo?", unidad: "usd", tipo: "barras", barras: barrasDe(imUso, "uso_economico_cod", 7), periodo: String(ya),
  frase: () => `Importaciones de ${ya} según para qué se usan, en millones de dólares.`, lectura: "Agrupa lo que el país compró afuera según su uso: bienes de capital, combustibles, consumo, etc." });

// ---------- TRABAJO Y POBREZA ----------
const po = await cargar("pobreza_eph");
const pP = serie("Personas en situación de pobreza", po, (r) => sem(r.anio, r.semestre), (r) => r.tasa_pobreza_personas);
const pI = serie("Personas en situación de indigencia", po, (r) => sem(r.anio, r.semestre), (r) => r.tasa_indigencia_personas);
agregar({ id: "pobreza", seccion: "trabajo-y-pobreza", destacado: true, titulo: "¿Cuántas personas son pobres?", unidad: "%", tipo: "lineas", series: [pP, pI],
  frase: () => `En el ${ult(pP).x}, ${f(ult(pP).y)} de cada 100 personas vivía en la pobreza y ${f(ult(pI).y)} en la indigencia.`,
  lectura: "Es el porcentaje de personas cuyos ingresos no alcanzan para cubrir las canastas básicas. La indigencia es la situación más grave: ni siquiera alcanza para comer." });
const tr = await cargar("mercado_trabajo_eph");
const tD = serie("Sin empleo", tr, (r) => trim(r.anio, r.trimestre), (r) => r.tasa_de_desocupacion);
agregar({ id: "desocupacion", seccion: "trabajo-y-pobreza", destacado: true, titulo: "¿Cuánta gente no tiene trabajo?", unidad: "%", tipo: "lineas", series: [tD],
  frase: () => `En el ${ult(tD).x}, ${f(ult(tD).y)} de cada 100 personas que trabajan o buscan trabajo no tenía empleo.`,
  lectura: "Es la tasa de desocupación: cuenta solo a quienes buscan trabajo activamente y no lo consiguen." });
const tF = serie("Empleo formal (en blanco)", tr, (r) => trim(r.anio, r.trimestre), (r) => r.tasa_de_empleo_formal);
const tI = serie("Empleo informal (en negro)", tr, (r) => trim(r.anio, r.trimestre), (r) => r.tasa_de_empleo_informal);
agregar({ id: "empleo", seccion: "trabajo-y-pobreza", titulo: "¿Cuánto empleo es en blanco y cuánto en negro?", unidad: "%", tipo: "lineas", series: [tF, tI],
  frase: () => `En el ${ult(tF).x}, de cada 100 personas, ${f(ult(tF).y)} tenían un empleo formal y ${f(ult(tI).y)} uno informal.`,
  lectura: "Se calcula sobre toda la población. Formal es con aportes y derechos laborales; informal, sin ellos." });

const sal = await cargar("indice_salarios", (r) => r.descripcion === "Nivel general" && r.tipo_de_indicador === "v_ia");
const sS = serie("Salarios", sal, (r) => mes(r.anio, r.mes), (r) => r.valor);
const comunes = new Set(sS.puntos.map((p) => p.x));
const pS = { nombre: "Precios", puntos: ipcA.puntos.filter((p) => comunes.has(p.x)) };
const sS2 = { nombre: "Salarios", puntos: sS.puntos.filter((p) => pS.puntos.some((q) => q.x === p.x)) };
agregar({ id: "salarios_precios", seccion: "trabajo-y-pobreza", titulo: "¿Los sueldos le ganan a los precios?", unidad: "%", tipo: "lineas", series: [sS2, pS],
  frase: () => `En ${ult(sS2).x}, los salarios subieron ${f(ult(sS2).y)}% y los precios ${f(ult(pS).y)}% en los últimos 12 meses.`,
  lectura: "Si la línea de salarios está por encima de la de precios, los sueldos subieron más que la inflación y alcanzan para comprar más." });

// ---------- POBLACIÓN ----------
const pn = await cargar("proyecciones_poblacion_nacional_2022_2040");
const porAnio = {}, mayores = {};
for (const r of pn) { if (!num(r.poblacion)) continue; porAnio[r.fecha] = (porAnio[r.fecha] ?? 0) + r.poblacion; if (r.edad >= 65) mayores[r.fecha] = (mayores[r.fecha] ?? 0) + r.poblacion; }
const años = Object.keys(porAnio).map(Number).sort((a, b) => a - b);
const sPob = { nombre: "Población total", puntos: años.map((a) => ({ x: String(a), y: Math.round(porAnio[a] / 1e4) / 100 })) };
const aHoy = 2026, aFin = años[años.length - 1];
agregar({ id: "poblacion_total", seccion: "poblacion", titulo: "¿Cuántos somos y cuántos seremos?", unidad: "millones", tipo: "lineas", series: [sPob],
  frase: () => `En ${aHoy} somos unos ${f(porAnio[aHoy] / 1e6)} millones de personas; en ${aFin} seríamos ${f(porAnio[aFin] / 1e6)} millones.`,
  lectura: "Son proyecciones del INDEC: estimaciones de cuánta población habrá cada año, no datos de personas contadas." });
const sMay = { nombre: "Personas de 65 años o más", puntos: años.map((a) => ({ x: String(a), y: Math.round((mayores[a] / porAnio[a]) * 1000) / 10 })) };
agregar({ id: "mayores", seccion: "poblacion", titulo: "¿Cuántos adultos mayores habrá?", unidad: "%", tipo: "lineas", series: [sMay],
  frase: () => `En ${aHoy}, ${f(sMay.puntos.find((p) => p.x === String(aHoy)).y)} de cada 100 personas tiene 65 años o más; en ${aFin} serían ${f(ult(sMay).y)}.`,
  lectura: "Muestra cómo envejece la población: qué parte del total tiene 65 años o más." });
const pj = await cargar("proyecciones_poblacion_jurisdiccion_2022_2040", (r) => r.fecha === String(aHoy) && num(r.poblacion));
const porProv = new Map();
for (const r of pj) porProv.set(r.jurisdiccion_nom, (porProv.get(r.jurisdiccion_nom) ?? 0) + r.poblacion);
agregar({ id: "provincias", seccion: "poblacion", titulo: "¿Dónde vive la gente?", unidad: "personas", tipo: "barras",
  barras: top(porProv, 24).map(([n, v]) => ({ nombre: n, valor: v })), periodo: String(aHoy),
  frase: () => `Población estimada de cada provincia en ${aHoy}.`, lectura: "Cuanto más larga la barra, más personas viven en esa provincia (estimación del INDEC)." });


// ---------- Ayudas para las vistas siguientes ----------
const alinear = (series) => {
  const comunes = series.map((s) => new Set(s.puntos.map((p) => p.x))).reduce((a, b) => new Set([...a].filter((x) => b.has(x))));
  return series.map((s) => ({ ...s, puntos: s.puntos.filter((p) => comunes.has(p.x)) }));
};
const ultimoPeriodo = (rows) => Math.max(...rows.map((r) => r.anio * 100 + r.mes));
const delPeriodo = (rows, per) => rows.filter((r) => r.anio * 100 + r.mes === per);
const pmes = (per) => mes(Math.floor(per / 100), per % 100).x;
const extremos = (arr, n) => (arr.length > 2 * n ? [...arr.slice(0, n), ...arr.slice(-n)] : arr);
const mas = (y) => `${f(Math.abs(y))}% ${y >= 0 ? "más" : "menos"}`;

// ---------- PRECIOS (continuación) ----------
const icc = await cargar("icc_precios_construccion", (r) => r.tipo_de_indicador === "v_ia" && num(r.valor));
const iccS = (n, d, nivel) => serie(n, icc.filter((r) => r.descripcion === d && r.nivel === nivel), (r) => mes(r.anio, r.mes), (r) => r.valor);
const [iccG, iccM, iccO] = alinear([iccS("Construir en total", "Nivel general", "Nivel general"), iccS("Materiales", "Materiales", "Capitulo"), iccS("Mano de obra", "Mano de obra", "Capitulo")]);
agregar({ id: "construccion", seccion: "precios", titulo: "¿Cuánto cuesta construir?", unidad: "%", tipo: "lineas", series: [iccG, iccM, iccO],
  frase: () => `En ${ult(iccG).x}, construir costaba ${f(ult(iccG).y)}% más que un año antes: los materiales subieron ${f(ult(iccM).y)}% y la mano de obra ${f(ult(iccO).y)}%.`,
  lectura: "Compara cada mes con el mismo mes del año anterior. Muestra cuánto aumentó el costo total de construir una vivienda y cuánto pesan los materiales y los sueldos de la obra." });
const iccP = icc.filter((r) => r.nivel === "Producto" && !/^Alquiler/i.test(r.descripcion));
const iccPer = iccP.length ? ultimoPeriodo(iccP) : 0;
agregar({ id: "materiales", seccion: "precios", titulo: "¿Cuánto subieron los materiales de construcción?", unidad: "%", tipo: "barras", periodo: pmes(iccPer),
  barras: delPeriodo(iccP, iccPer).map((r) => ({ nombre: r.descripcion, valor: Math.round(r.valor * 10) / 10 })).sort((a, b) => b.valor - a.valor),
  frase: () => `Cuánto subió el precio de cada material de construcción en los 12 meses hasta ${pmes(iccPer)}.`,
  lectura: "Cada barra es el aumento de precio de un material frente al mismo mes del año anterior." });

const sp = await cargar("sipm_precios_mayoristas", (r) => r.descripcion === "Nivel general" && r.tipo_de_indicador === "v_ia" && num(r.valor));
const spS = (n, ind) => serie(n, sp.filter((r) => r.indicador === ind), (r) => mes(r.anio, r.mes), (r) => r.valor);
const [may, prd, con] = alinear([spS("Precios mayoristas (lo que paga un comercio)", "IPIM"), spS("Precios de productor (lo que recibe quien produce)", "IPP"), { nombre: "Precios al consumidor", puntos: ipcA.puntos }]);
agregar({ id: "mayoristas", seccion: "precios", titulo: "¿Cuánto suben los precios antes de llegar al consumidor?", unidad: "%", tipo: "lineas", series: [may, prd, con],
  frase: () => `En ${ult(may).x}, los precios mayoristas subieron ${f(ult(may).y)}% en un año, los de productor ${f(ult(prd).y)}% y los de consumo ${f(ult(con).y)}%.`,
  lectura: "Los precios mayoristas y de productor suelen anticipar lo que después pasa en los comercios. Si suben más que los de consumo, puede haber presión a futuro." });

// ---------- ACTIVIDAD (continuación) ----------
const im = await cargar("ipi_manufacturero", (r) => r.serie === "Serie original" && r.tipo_de_indicador === "Variación interanual" && num(r.valor));
const imG = serie("Industria", im.filter((r) => r.codigo_CLaNAE_2004 === "D"), (r) => mes(r.anio, r.mes), (r) => r.valor);
agregar({ id: "industria", seccion: "actividad-economica", titulo: "¿Produce más o menos la industria?", unidad: "%", tipo: "lineas", series: [imG],
  frase: () => `En ${ult(imG).x}, la industria produjo ${mas(ult(imG).y)} que en el mismo mes del año anterior.`,
  lectura: "Por encima de cero, las fábricas produjeron más que hace un año; por debajo, menos. Incluye alimentos, autos, textiles, maquinaria y más." });
const imR = im.filter((r) => /^\d{2}$/.test(r.codigo_CLaNAE_2004));
const imPer = imR.length ? ultimoPeriodo(imR) : 0;
agregar({ id: "industria_ramas", seccion: "actividad-economica", titulo: "¿Qué industrias crecen y cuáles caen?", unidad: "%", tipo: "barras", periodo: pmes(imPer),
  barras: extremos(delPeriodo(imR, imPer).map((r) => ({ nombre: r.descripcion, valor: Math.round(r.valor * 10) / 10 })).sort((a, b) => b.valor - a.valor), 6),
  frase: () => `Las 6 ramas industriales que más crecieron y las 6 que más cayeron en ${pmes(imPer)}, frente al año anterior.`,
  lectura: "Hacia la derecha, ramas que produjeron más que hace un año; hacia la izquierda, menos." });

const mi = await cargar("ipi_minero", (r) => r.serie === "Serie Original" && r.tipo_de_indicador === "Variación interanual" && num(r.valor));
const miG = serie("Minería", mi.filter((r) => r.descripcion === "Nivel General - IPI Minero"), (r) => mes(r.anio, r.mes), (r) => r.valor);
agregar({ id: "mineria", seccion: "actividad-economica", titulo: "¿Cómo está la minería, el petróleo y el gas?", unidad: "%", tipo: "lineas", series: [miG],
  frase: () => `En ${ult(miG).x}, la minería (incluye petróleo y gas) produjo ${mas(ult(miG).y)} que un año antes.`,
  lectura: "Por encima de cero, el sector produjo más que en el mismo mes del año anterior; por debajo, menos." });
const miPer = mi.length ? ultimoPeriodo(mi) : 0;
agregar({ id: "mineria_detalle", seccion: "actividad-economica", titulo: "¿Qué se extrae más: petróleo, gas u oro?", unidad: "%", tipo: "barras", periodo: pmes(miPer),
  barras: delPeriodo(mi, miPer).filter((r) => ["Petróleo crudo", "Gas natural", "Plata y oro y sus concentrados"].includes(r.descripcion)).map((r) => ({ nombre: r.descripcion, valor: Math.round(r.valor * 10) / 10 })).sort((a, b) => b.valor - a.valor),
  frase: () => `Cambio en la producción de petróleo, gas y oro y plata en ${pmes(miPer)}, frente al año anterior.`,
  lectura: "Cada barra compara la producción de ese producto con la del mismo mes del año anterior." });

// ---------- OBRAS PÚBLICAS ----------
const ob = await cargar("redeterminacion_precios_contratos_obras_publicas", (r) => r.inciso !== "-" && r.tipo_de_indicador === "v_ia" && num(r.valor));
const obS = (n, d) => serie(n, ob.filter((r) => r.descripcion_inciso === d), (r) => mes(r.anio, r.mes), (r) => r.valor);
const [obMo, obCe, obAc] = alinear([obS("Mano de obra", "Mano de obra"), obS("Cemento", "Cemento"), obS("Acero (hierro aletado)", "Aceros - Hierro aletado")]);
agregar({ id: "obras_costos", seccion: "obras-publicas", titulo: "¿Cuánto sube el costo de las obras del Estado?", unidad: "%", tipo: "lineas", series: [obMo, obCe, obAc],
  frase: () => `En ${ult(obMo).x}, en 12 meses la mano de obra subió ${f(ult(obMo).y)}%, el cemento ${f(ult(obCe).y)}% y el acero ${f(ult(obAc).y)}%.`,
  lectura: "Cuando se construye una obra pública, el Estado actualiza lo que paga según cuánto suben estos costos. Cada línea muestra el aumento de los últimos 12 meses." });
const obPer = ob.length ? ultimoPeriodo(ob) : 0;
const obMapa = new Map();
for (const r of delPeriodo(ob, obPer)) obMapa.set(r.descripcion_inciso, Math.round(r.valor * 10) / 10);
agregar({ id: "obras_rubros", seccion: "obras-publicas", titulo: "¿Qué parte de una obra se encareció más?", unidad: "%", tipo: "barras", periodo: pmes(obPer),
  barras: [...obMapa.entries()].map(([nombre, valor]) => ({ nombre, valor })).sort((a, b) => b.valor - a.valor),
  frase: () => `Aumento de cada rubro de una obra en los 12 meses hasta ${pmes(obPer)}.`,
  lectura: "Cada barra es un rubro de la obra (albañilería, pisos, cemento, etc.) y cuánto subió su costo en un año." });

// ---------- POBLACIÓN (continuación) ----------
const pd = await cargar("estimaciones_poblacion_departamento_2022_2035", (r) => num(r.poblacion) && ["2026", "2035"].includes(r.fecha));
const dep = new Map();
for (const r of pd) {
  const e = dep.get(r.departamento_cod) ?? { nombre: `${r.departamento_nom} (${r.jurisdiccion_nom})`, a: 0, b: 0 };
  if (r.fecha === "2026") e.a += r.poblacion; else e.b += r.poblacion;
  dep.set(r.departamento_cod, e);
}
const deps = [...dep.values()];
agregar({ id: "departamentos", seccion: "poblacion", titulo: "¿Cuáles son los departamentos más poblados?", unidad: "personas", tipo: "barras", periodo: "2026",
  barras: deps.sort((a, b) => b.a - a.a).slice(0, 12).map((e) => ({ nombre: e.nombre, valor: e.a })),
  frase: () => "Los 12 departamentos (o partidos) con más habitantes en 2026.",
  lectura: "Un departamento es la división dentro de una provincia (en Buenos Aires se llaman partidos). Cuanto más larga la barra, más personas viven allí." });
agregar({ id: "crecimiento_deptos", seccion: "poblacion", titulo: "¿Dónde crece más la población?", unidad: "%", tipo: "barras", periodo: "2026-2035",
  barras: deps.filter((e) => e.a >= 50000).map((e) => ({ nombre: e.nombre, valor: Math.round(((e.b - e.a) / e.a) * 1000) / 10 })).sort((a, b) => b.valor - a.valor).slice(0, 10),
  frase: () => "Los 10 departamentos grandes (más de 50.000 habitantes) donde más crecería la población entre 2026 y 2035.",
  lectura: "Cada barra es cuánto aumentaría la población de ese lugar en nueve años, según las proyecciones del INDEC." });


// ---------- MAPAS (provincias y departamentos) ----------
const redond = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const edadMin = (nom) => { const m = /^(\d+)/.exec(nom ?? ""); return m ? Number(m[1]) : null; };
const prAll = await cargar("proyecciones_poblacion_jurisdiccion_2022_2040", (r) => num(r.poblacion) && ["2026", "2040"].includes(r.fecha));
const pr = {};
for (const r of prAll) {
  const e = (pr[r.jurisdiccion_cod] ??= { a: 0, b: 0, may: 0, nombre: r.jurisdiccion_nom });
  if (r.fecha === "2026") { e.a += r.poblacion; if ((edadMin(r.edad_nom) ?? 0) >= 65) e.may += r.poblacion; } else e.b += r.poblacion;
}
const deMapa = (obj, f) => Object.fromEntries(Object.entries(obj).map(([c, e]) => [c, f(e)]));
const topP = Object.values(pr).sort((a, b) => b.a - a.a)[0];
agregar({ id: "mapa_provincias", seccion: "poblacion", tipo: "mapa", nivel: "provincias", unidad: "personas",
  indicadores: [
    { id: "pob", titulo: "Población 2026", unidad: "personas", valores: deMapa(pr, (e) => e.a) },
    { id: "crec", titulo: "Cambio proyectado 2026-2040", unidad: "%", valores: deMapa(pr, (e) => redond(((e.b - e.a) / e.a) * 100)) },
    { id: "may", titulo: "Personas de 65 años o más (% de la población)", unidad: "%", valores: deMapa(pr, (e) => redond((e.may / e.a) * 100)) },
  ],
  frase: () => `La provincia más poblada en 2026 es ${topP.nombre}, con ${f(topP.a, 0)} habitantes.` });
const deps2 = [...dep.entries()];
const topD = deps2.sort((a, b) => b[1].a - a[1].a)[0][1];
agregar({ id: "mapa_departamentos", seccion: "poblacion", tipo: "mapa", nivel: "departamentos", unidad: "personas",
  indicadores: [
    { id: "pob", titulo: "Población 2026", unidad: "personas", valores: Object.fromEntries(deps2.map(([c, e]) => [c, e.a])) },
    { id: "crec", titulo: "Cambio proyectado 2026-2035", unidad: "%", valores: Object.fromEntries(deps2.filter(([, e]) => e.a > 0).map(([c, e]) => [c, redond(((e.b - e.a) / e.a) * 100)])) },
  ],
  frase: () => `El departamento más poblado en 2026 es ${topD.nombre}, con ${f(topD.a, 0)} habitantes.` });

// ---------- Títulos concretos y descripción de cada gráfico ----------
const TEXTO = {
  ipc_mensual: ["Inflación mensual", "Inflación mensual (variación porcentual respecto del mes anterior) en función del tiempo"],
  ipc_anual: ["Inflación interanual", "Inflación interanual (variación porcentual respecto del mismo mes del año anterior) en función del tiempo"],
  canastas: ["Canastas básicas: indigencia y pobreza", "Valor mensual de la canasta básica alimentaria y de la canasta básica total de un adulto, en pesos, en función del tiempo"],
  crianza: ["Costo de crianza", "Costo mensual de criar a un niño o niña según su edad, en pesos, en función del tiempo"],
  construccion: ["Costo de la construcción", "Variación interanual del costo de construir (total, materiales y mano de obra) en función del tiempo"],
  materiales: ["Materiales de construcción", "Gráfico de barras: aumento interanual del precio de cada material de construcción"],
  mayoristas: ["Precios mayoristas, de productor y de consumo", "Variación interanual de los precios mayoristas, de productor y de consumo en función del tiempo"],
  emae_anual: ["Actividad económica (EMAE)", "Variación interanual de la actividad económica en función del tiempo"],
  emae_sectores: ["Actividad económica por sector", "Gráfico de barras: variación interanual de la actividad de cada sector"],
  industria: ["Producción industrial", "Variación interanual de la producción industrial en función del tiempo"],
  industria_ramas: ["Producción industrial por rama", "Gráfico de barras: variación interanual de la producción de cada rama industrial"],
  mineria: ["Producción minera", "Variación interanual de la producción minera en función del tiempo"],
  mineria_detalle: ["Petróleo, gas y oro y plata", "Gráfico de barras: variación interanual de la producción de petróleo, gas natural y oro y plata"],
  comercio_anual: ["Exportaciones e importaciones", "Exportaciones e importaciones anuales, en millones de dólares, en función del tiempo"],
  export_rubros: ["Exportaciones por rubro", "Gráfico de barras: exportaciones por rubro, en millones de dólares"],
  export_paises: ["Exportaciones por país de destino", "Gráfico de barras: exportaciones por país de destino, en millones de dólares"],
  import_usos: ["Importaciones por uso económico", "Gráfico de barras: importaciones según su uso económico, en millones de dólares"],
  pobreza: ["Pobreza e indigencia", "Porcentaje de personas en situación de pobreza y de indigencia, por semestre, en función del tiempo"],
  desocupacion: ["Desocupación", "Tasa de desocupación, por trimestre, en función del tiempo"],
  empleo: ["Empleo formal e informal", "Porcentaje de la población con empleo formal y con empleo informal, por trimestre, en función del tiempo"],
  salarios_precios: ["Salarios e inflación", "Variación interanual de los salarios y de los precios al consumidor en función del tiempo"],
  obras_costos: ["Costo de las obras públicas", "Variación interanual del costo de la mano de obra, el cemento y el acero en obras públicas, en función del tiempo"],
  obras_rubros: ["Costo de las obras públicas por rubro", "Gráfico de barras: variación interanual del costo de cada rubro de una obra"],
  poblacion_total: ["Población total", "Población total estimada y proyectada, en millones de personas, por año"],
  mayores: ["Población de 65 años o más", "Porcentaje de la población que tiene 65 años o más, por año, en función del tiempo"],
  provincias: ["Población por provincia", "Gráfico de barras: población estimada de cada provincia"],
  departamentos: ["Población por departamento", "Gráfico de barras: los departamentos con más habitantes"],
  mapa_provincias: ["Mapa de la población por provincia", "Mapa de la Argentina coloreado por provincia: población 2026, cambio proyectado 2026-2040 y porcentaje de personas de 65 años o más"],
  mapa_departamentos: ["Mapa de la población por departamento", "Mapa de la Argentina coloreado por departamento: población 2026 y cambio proyectado 2026-2035"],
  crecimiento_deptos: ["Crecimiento proyectado de la población", "Gráfico de barras: crecimiento proyectado de la población entre 2026 y 2035 por departamento"],
};
const FREC = { pobreza: "semestre", desocupacion: "trimestre", empleo: "trimestre", comercio_anual: "año", poblacion_total: "año", mayores: "año" };
const INDEC = "INDEC";
for (const v of vistas) {
  const t = TEXTO[v.id];
  if (t) [v.titulo, v.grafico] = t;
  v.frec = FREC[v.id] ?? "mes";
  v.fuente = INDEC;
}

// ---------- Series de datos.gob.ar (se descargan con scripts/fetch-series.mjs) ----------
vistas.push(...vistasDeSeries());
vistas.push(...vistasDerivadas(vistas));
vistas.push(...vistasDeMundo());

writeFileSync("data/vistas.json", JSON.stringify({ vistas: vistas.map((v) => ({ ...v, lectura: undefined, frase: typeof v.frase === "function" ? v.frase() : v.frase })) }));
console.log(`✔ ${vistas.length} vistas generadas`);
for (const v of vistas) console.log(` - ${v.id}: ${typeof v.frase === "function" ? v.frase() : v.frase}`);
