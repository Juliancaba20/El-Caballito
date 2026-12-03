// Genera los mapas (provincias y departamentos) como trazados SVG listos para dibujar.
// Se ejecuta UNA vez (la geografía casi no cambia). El resultado queda en public/geo/.
// Requiere (sin guardarlos en package.json):  npm i --no-save topojson-client topojson-simplify d3-geo
// Uso: node scripts/geo/generar-geometria.mjs <departamentos.topojson> <estimaciones_departamento.ndjson.gz> [carpeta_salida]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { feature, merge } from "topojson-client";
import { presimplify, simplify } from "topojson-simplify";
import { geoConicConformal, geoPath } from "d3-geo";

const [, , ARCH_TOPO, ARCH_INDEC, SALIDA = "public/geo"] = process.argv;
const ANCHO = 560;
const PUNTOS_DEP = 20000, PUNTOS_PROV = 9000; // cantidad aproximada de puntos que se conservan (departamentos / provincias)

const PROV = { "CIUDAD AUTONOMA DE BUENOS AIRES": ["02", "Ciudad Autónoma de Buenos Aires"], "BUENOS AIRES": ["06", "Buenos Aires"], CATAMARCA: ["10", "Catamarca"], CORDOBA: ["14", "Córdoba"], CORRIENTES: ["18", "Corrientes"], CHACO: ["22", "Chaco"], CHUBUT: ["26", "Chubut"], "ENTRE RIOS": ["30", "Entre Ríos"], FORMOSA: ["34", "Formosa"], JUJUY: ["38", "Jujuy"], "LA PAMPA": ["42", "La Pampa"], "LA RIOJA": ["46", "La Rioja"], MENDOZA: ["50", "Mendoza"], MISIONES: ["54", "Misiones"], NEUQUEN: ["58", "Neuquén"], "RIO NEGRO": ["62", "Río Negro"], SALTA: ["66", "Salta"], "SAN JUAN": ["70", "San Juan"], "SAN LUIS": ["74", "San Luis"], "SANTA CRUZ": ["78", "Santa Cruz"], "SANTA FE": ["82", "Santa Fe"], "SANTIAGO DEL ESTERO": ["86", "Santiago del Estero"], TUCUMAN: ["90", "Tucumán"], "TIERRA DEL FUEGO": ["94", "Tierra del Fuego, Antártida e Islas del Atlántico Sur"] };

const norm = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^A-Za-z0-9 ]/g, " ").toUpperCase().replace(/\s+/g, " ").trim();
const canon = (s) => norm(s).replace(/\b(DOCTOR|DR)\b/g, "DR").replace(/\b(GENERAL|GRAL)\b/g, "GRAL").replace(/\b(CORONEL|CNEL)\b/g, "CNEL").replace(/\b(TENIENTE|TTE)\b/g, "TTE").replace(/\b(PRESIDENTE|PTE|PDTE)\b/g, "PTE").replace(/\b(CAPITAN|CAP)\b/g, "CAP").replace(/\b(SANTA|STA)\b/g, "STA").replace(/\b(SANTO|STO)\b/g, "STO").replace(/\bDE LA\b|\bDEL\b|\bDE\b/g, " ").replace(/\s+/g, " ").trim();
const bigr = (s) => { const t = ` ${s} `; const r = new Set(); for (let i = 0; i < t.length - 1; i++) r.add(t.slice(i, i + 2)); return r; };
const dice = (a, b) => { const A = bigr(a), B = bigr(b); let n = 0; for (const x of A) if (B.has(x)) n++; return (2 * n) / (A.size + B.size || 1); };

// --- datos del INDEC: departamentos con su código ---
const indec = new Map();
for (const l of gunzipSync(readFileSync(ARCH_INDEC)).toString("utf8").split("\n")) {
  if (!l) continue;
  const r = JSON.parse(l);
  indec.set(r.departamento_cod, { cod: r.departamento_cod, nombre: r.departamento_nom, prov: r.departamento_cod.slice(0, 2) });
}

// --- geometría ---
let topo = JSON.parse(readFileSync(ARCH_TOPO, "utf8"));
const nombreObj = Object.keys(topo.objects)[0];
const original = presimplify(topo);
const puntos = (t) => t.arcs.reduce((n, a) => n + a.length, 0);
function simplificarA(objetivo) { // busca el umbral que deja ~objetivo puntos
  let lo = 1e-12, hi = 1, mejor = original;
  for (let i = 0; i < 40; i++) {
    const mid = Math.sqrt(lo * hi), t = simplify(original, mid);
    if (puntos(t) > objetivo) lo = mid; else { hi = mid; mejor = t; }
  }
  return mejor;
}
topo = simplificarA(PUNTOS_DEP);
const topoProv = simplificarA(PUNTOS_PROV);
console.log(`Puntos: original ${puntos(original)}, departamentos ${puntos(topo)}, provincias ${puntos(topoProv)}`);
const geoms = topo.objects[nombreObj].geometries;
const provDe = (g) => PROV[norm((g.properties ?? g).provincia)];

// --- emparejar departamentos por nombre dentro de cada provincia ---
const asignado = new Map(); // id del polígono -> depto INDEC
const sinPoligono = [];
for (const [, p] of Object.entries(PROV)) {
  const deptos = [...indec.values()].filter((d) => d.prov === p[0]);
  const polis = geoms.filter((g) => provDe(g)?.[0] === p[0]);
  const libres = new Set(polis);
  const pendientes = [];
  for (const d of deptos) {
    const g = [...libres].find((x) => norm(x.properties.departamento) === norm(d.nombre)) ?? [...libres].find((x) => canon(x.properties.departamento) === canon(d.nombre));
    if (g) { asignado.set(g.properties.id, d); libres.delete(g); } else pendientes.push(d);
  }
  for (const d of pendientes) { // aproximado
    let mejor = null, mej = 0.72;
    for (const g of libres) { const s = dice(canon(g.properties.departamento), canon(d.nombre)); if (s > mej) { mej = s; mejor = g; } }
    if (mejor) { asignado.set(mejor.properties.id, d); libres.delete(mejor); } else sinPoligono.push(`${p[1]}: ${d.nombre}`);
  }
}

// --- proyección: se excluyen la Antártida y las islas lejanas para que el mapa no se achique ---
const dentro = (poly) => { const a = poly[0], lon = a.reduce((s, c) => s + c[0], 0) / a.length, lat = a.reduce((s, c) => s + c[1], 0) / a.length; return lon > -75 && lon < -52 && lat > -56 && lat < -21; };
const recortar = (f) => {
  const g = f.geometry; if (!g) return f;
  const polis = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const ok = polis.filter(dentro);
  return ok.length ? { ...f, geometry: { type: "MultiPolygon", coordinates: ok } } : null;
};
const feats = feature(topo, topo.objects[nombreObj]).features.map((f) => recortar(f)).filter(Boolean);
const proj = geoConicConformal().parallels([-35, -50]).rotate([66, 0]);
proj.fitWidth(ANCHO - 20, { type: "FeatureCollection", features: feats }).translate([0, 0]);
// fitWidth ya posiciona; recalculamos con márgenes
const col = { type: "FeatureCollection", features: feats };
proj.fitExtent([[10, 10], [ANCHO - 10, 10 + (ANCHO - 20) * 2.2]], col);
const trazador = geoPath(proj).digits(1);
const [[x0, y0], [x1, y1]] = trazador.bounds(col);
const alto = Math.ceil(y1 + 10);
console.log(`Mapa: ${ANCHO} x ${alto}  (contenido ${Math.round(x1 - x0)} x ${Math.round(y1 - y0)})`);

const redondo = (b) => b.flat().map((n) => Math.round(n * 10) / 10);
const items = [];
for (const f of feature(topo, topo.objects[nombreObj]).features) {
  const r = recortar(f); if (!r) continue;
  const d = trazador(r); if (!d) continue;
  const depto = asignado.get(f.properties.id);
  items.push({ cod: depto?.cod ?? `x${f.properties.id}`, nombre: depto?.nombre ?? f.properties.departamento, prov: provDe(f.properties)?.[0], d, bb: redondo(trazador.bounds(r)) });
}
const provincias = [];
for (const [clave, p] of Object.entries(PROV)) {
  const gs = topoProv.objects[nombreObj].geometries.filter((g) => provDe(g)?.[0] === p[0]);
  const m = recortar({ type: "Feature", geometry: merge(topoProv, gs) }); if (!m) continue;
  provincias.push({ cod: p[0], nombre: p[1], d: trazador(m), bb: redondo(trazador.bounds(m)) });
}
mkdirSync(SALIDA, { recursive: true });
writeFileSync(`${SALIDA}/departamentos.json`, JSON.stringify({ ancho: ANCHO, alto, items }));
writeFileSync(`${SALIDA}/provincias.json`, JSON.stringify({ ancho: ANCHO, alto, items: provincias }));
const emparejados = items.filter((i) => !String(i.cod).startsWith("x")).length;
console.log(`Departamentos: ${items.length} polígonos, ${emparejados} con código INDEC; provincias: ${provincias.length}`);
console.log(`Departamentos del INDEC sin polígono (${sinPoligono.length}): ${sinPoligono.join("; ")}`);
console.log(`Polígonos sin departamento INDEC: ${items.filter((i) => String(i.cod).startsWith("x")).map((i) => i.nombre).join("; ") || "ninguno"}`);
