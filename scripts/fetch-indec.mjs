// Descarga las tablas del Catálogo API-INDEC y las guarda en data/raw/<tabla>.ndjson.gz
// Uso: npm run datos   (lee INDEC_API_TOKEN de .env.local o del entorno)
// El token se lee SIEMPRE de la variable de entorno; nunca se escribe en archivos.
import { createWriteStream, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { createGzip } from "node:zlib";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

// Lee .env.local (si existe) sin depender de librerías. Una variable ya definida en el
// entorno (por ejemplo, el secreto de GitHub Actions) tiene prioridad sobre el archivo.
function cargarEnvLocal(archivo = ".env.local") {
  let texto;
  try {
    texto = readFileSync(archivo, "utf8");
  } catch {
    return; // sin archivo: se usa solo el entorno
  }
  for (const linea of texto.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const m = linea.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || linea.trim().startsWith("#")) continue;
    let valor = m[2];
    if (/^(["']).*\1$/.test(valor)) valor = valor.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = valor;
  }
}
cargarEnvLocal();

const BASE = "https://api.indec.gob.ar/v1";
const TOKEN = process.env.INDEC_API_TOKEN;
const PAGINA = 1000;
const PAUSA_MS = 250;

if (!TOKEN) {
  console.error("Falta INDEC_API_TOKEN: defínalo en .env.local o como variable de entorno.");
  process.exit(1);
}

const TABLAS = [
  "canasta-crianza", "comercio_exterior_exportacion_bienes", "comercio_exterior_importacion_bienes",
  "comercio_exterior_nomenclaturas", "estimaciones_poblacion_departamento_2022_2035",
  "estimador-mensual-de-actividad-economica-nivel-general", "estimador-mensual-de-actividad-economica-sectores",
  "icc_precios_construccion", "indice_salarios", "ipc_nacional", "ipi_manufacturero", "ipi_minero",
  "mercado_trabajo_eph", "pobreza_eph", "proyecciones_poblacion_jurisdiccion_2022_2040",
  "proyecciones_poblacion_nacional_2022_2040", "redeterminacion_precios_contratos_obras_publicas",
  "sipm_precios_mayoristas", "valorizacion_canastas_cba_cbt",
];

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(url, intentos = 5) {
  for (let i = 1; i <= intentos; i++) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/json", Prefer: "count=exact" },
    });
    if (res.ok) return res;
    if (res.status === 429 || res.status >= 500) {
      await dormir(1000 * 2 ** i); // espera creciente ante límites de uso o fallas temporales
      continue;
    }
    throw new Error(`HTTP ${res.status} en ${url}`);
  }
  throw new Error(`Se agotaron los reintentos en ${url}`);
}

const MAX_COMPLETAS = 20000; // tablas chicas viajan completas al sitio; las grandes solo con vista previa
const MAX_DISTINTOS = 60;

async function bajarTabla(tabla) {
  const salida = createGzip();
  const muestra = [];
  let completas = [];
  const distintos = {};
  const tipos = {};
  const hash = createHash("sha256");
  const archivo = pipeline(salida, createWriteStream(`data/raw/${tabla}.ndjson.gz`));
  let filas = 0;
  let total = null;
  for (let offset = 0; ; offset += PAGINA) {
    const res = await pedir(`${BASE}/${tabla}?limit=${PAGINA}&offset=${offset}`);
    if (total === null) total = Number(res.headers.get("content-range")?.split("/")[1]) || null;
    const datos = await res.json();
    for (const f of datos) {
      const linea = JSON.stringify(f);
      hash.update(linea);
      salida.write(linea + "\n");
      if (muestra.length < 200) muestra.push(f);
      if (completas && completas.length < MAX_COMPLETAS) completas.push(f);
      else completas = null;
      for (const [k, v] of Object.entries(f)) {
        if (v === null || v === undefined) continue;
        tipos[k] ??= typeof v === "number" ? "numero" : "texto";
        const set = (distintos[k] ??= new Set());
        if (set.size <= MAX_DISTINTOS) set.add(v);
      }
    }
    filas += datos.length;
    if (datos.length < PAGINA) break;
    await dormir(PAUSA_MS);
  }
  salida.end();
  await archivo;
  const columnas = Object.keys(tipos).map((nombre) => ({
    nombre,
    tipo: tipos[nombre],
    distintos: distintos[nombre].size <= MAX_DISTINTOS ? distintos[nombre].size : null,
  }));
  await mkdir("data/web", { recursive: true });
  await writeFile(`data/web/${tabla}.json`, JSON.stringify({ tabla, filas, columnas, muestra, completas }));
  return { tabla, filas, esperadas: total, hash: hash.digest("hex").slice(0, 16) };
}

await mkdir("data/raw", { recursive: true });
const elegidas = process.argv.slice(2);
const lista = elegidas.length ? elegidas : TABLAS;
const informe = [];
for (const t of lista) {
  const r = await bajarTabla(t);
  const ok = r.esperadas === null || r.esperadas === r.filas;
  console.log(`${ok ? "✔" : "⚠"} ${t}: ${r.filas}${r.esperadas ? ` de ${r.esperadas}` : ""}`);
  informe.push(r);
}
// El manifiesto solo cambia si cambió algún dato: así no se generan cambios (ni publicaciones) innecesarios.
let previo = null;
try { previo = JSON.parse(readFileSync("data/manifest.json", "utf8")); } catch {}
const mapa = (m) => Object.fromEntries(m.map((t) => [t.tabla, t.hash]));
const mezclado = { ...mapa(previo?.tablas ?? []), ...mapa(informe) };
const hayCambios = !previo || JSON.stringify(mapa(previo.tablas)) !== JSON.stringify(mezclado);
if (hayCambios) {
  const todas = (previo?.tablas ?? []).filter((t) => !informe.some((i) => i.tabla === t.tabla)).concat(informe);
  await writeFile("data/manifest.json", JSON.stringify({ actualizado: new Date().toISOString(), tablas: todas }, null, 2));
  console.log("Datos nuevos: manifiesto actualizado.");
} else {
  console.log("Sin cambios en los datos del INDEC.");
}
