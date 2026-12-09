// Uso: npm run bcra:buscar -- "tipo de cambio"   (lista las variables del BCRA cuya descripción contiene el texto)
import { pedirJSON } from "./lib-http.mjs";

const BASE = process.env.BCRA_BASE ?? "https://api.bcra.gob.ar/estadisticas/v4.0";
const q = process.argv.slice(2).join(" ").toLowerCase();
if (!q) { console.error('Uso: npm run bcra:buscar -- "texto"'); process.exit(1); }
const sin = (t) => String(t).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const todo = [];
for (let offset = 0; offset < 10000; offset += 1000) {
  const j = await pedirJSON(`${BASE}/monetarias?limit=1000&offset=${offset}`);
  todo.push(...(j.results ?? []));
  if (!j.results?.length || todo.length >= (j.metadata?.resultset?.count ?? 0)) break;
}
const r = todo.filter((v) => sin(v.descripcion).includes(sin(q))).sort((a, b) => String(b.ultFechaInformada).localeCompare(String(a.ultFechaInformada)));
for (const v of r.slice(0, 40)) console.log(`${v.idVariable}\t${v.periodicidad}\t${v.ultFechaInformada}\t[${v.unidadExpresion}]\t${v.descripcion}`);
console.log(`\n${r.length} variables de ${todo.length}.`);
