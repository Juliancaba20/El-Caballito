// Descarga las tablas del Catálogo API-INDEC y las guarda en data/raw/<tabla>.ndjson.gz
// Uso: INDEC_API_TOKEN=... node scripts/fetch-indec.mjs [tabla ...]
// El token se lee SIEMPRE de la variable de entorno; nunca se escribe en archivos.
import { createWriteStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createGzip } from "node:zlib";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

const BASE = "https://api.indec.gob.ar/v1";
const TOKEN = process.env.INDEC_API_TOKEN;
const PAGINA = 1000;
const PAUSA_MS = 250;

if (!TOKEN) {
  console.error("Falta INDEC_API_TOKEN (variable de entorno).");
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

async function bajarTabla(tabla) {
  const salida = createGzip();
  const archivo = pipeline(salida, createWriteStream(`data/raw/${tabla}.ndjson.gz`));
  let filas = 0;
  let total = null;
  for (let offset = 0; ; offset += PAGINA) {
    const res = await pedir(`${BASE}/${tabla}?limit=${PAGINA}&offset=${offset}`);
    if (total === null) total = Number(res.headers.get("content-range")?.split("/")[1]) || null;
    const datos = await res.json();
    for (const f of datos) salida.write(JSON.stringify(f) + "\n");
    filas += datos.length;
    if (datos.length < PAGINA) break;
    await dormir(PAUSA_MS);
  }
  salida.end();
  await archivo;
  return { tabla, filas, esperadas: total };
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
await writeFile("data/manifest.json", JSON.stringify({ actualizado: new Date().toISOString(), tablas: informe }, null, 2));
