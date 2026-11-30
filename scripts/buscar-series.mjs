// Uso: npm run series:buscar -- "tipo de cambio"
const BASE = process.env.DATOS_GOB_BASE ?? "https://apis.datos.gob.ar/series/api";
const q = process.argv.slice(2).join(" ");
if (!q) { console.error('Uso: npm run series:buscar -- "texto a buscar"'); process.exit(1); }
const res = await fetch(`${BASE}/search/?${new URLSearchParams({ q, limit: "25" })}`);
if (!res.ok) { console.error(`Error HTTP ${res.status}`); process.exit(1); }
const j = await res.json();
for (const it of j.data ?? []) {
  const f = it.field ?? {};
  console.log(`${f.id}\n   ${f.title ?? f.description}\n   unidad: ${f.units ?? "?"} · hasta: ${(f.time_index_end ?? "?").slice(0, 10)} · fuente: ${it.dataset?.source ?? it.dataset?.title ?? "?"}`);
}
console.log(`\n${(j.data ?? []).length} resultados.`);
