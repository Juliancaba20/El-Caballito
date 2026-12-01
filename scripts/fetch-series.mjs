// Descarga las series elegidas de la API de Series de Tiempo (datos.gob.ar) y las guarda en data/series/.
// No necesita token. Nunca interrumpe el resto del proceso: si algo falla, lo informa y sigue.
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";

const BASE = process.env.DATOS_GOB_BASE ?? "https://apis.datos.gob.ar/series/api";
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(ruta, params, intentos = 4) {
  const url = `${BASE}${ruta}?${new URLSearchParams(params)}`;
  for (let i = 1; i <= intentos; i++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (res.ok) return await res.json();
      if (res.status === 429 || res.status >= 500) { await dormir(1000 * 2 ** i); continue; }
      throw new Error(`HTTP ${res.status}`);
    } catch (e) {
      if (i === intentos) throw e;
      await dormir(1000 * 2 ** i);
    }
  }
}

const frecDe = (t = "") => (/day|P1D/i.test(t) ? "dia" : /quarter|P3M/i.test(t) ? "trimestre" : /semester|P6M/i.test(t) ? "semestre" : /year|P1Y/i.test(t) ? "año" : "mes");
function etiqueta(f, frec) {
  const [a, m, d] = f.slice(0, 10).split("-").map(Number);
  if (frec === "año") return String(a);
  if (frec === "semestre") return `${m <= 6 ? 1 : 2}.º sem. ${a}`;
  if (frec === "trimestre") return `${Math.floor((m - 1) / 3) + 1}.º trim. ${a}`;
  if (frec === "dia") return `${d} ${MES[m - 1]} ${a}`;
  return `${MES[m - 1]} ${a}`;
}
const texto = (campo = {}, dataset = {}) => `${campo.title ?? ""} ${campo.description ?? ""} ${dataset.title ?? ""}`;

// Comprueba que un id existe y coincide con lo que buscamos.
// "exigir" se busca en título y descripción; "excluir" y "exigirTitulo" solo en el título (los nombres sueltos engañan menos).
async function probar(id, c) {
  try {
    const j = await pedir("/series/", { ids: id, limit: "1", metadata: "full" });
    const campo = j.meta?.[1]?.field ?? {}, dataset = j.meta?.[1]?.dataset ?? {};
    const t = texto(campo, dataset), titulo = String(campo.title ?? campo.description ?? id);
    if (!new RegExp(c.exigir, "i").test(t)) return null;
    if (c.exigirTitulo && !new RegExp(c.exigirTitulo, "i").test(titulo)) return null;
    if (c.excluir && new RegExp(c.excluir, "i").test(titulo)) return null;
    if (c.exigirUnidad && !new RegExp(c.exigirUnidad, "i").test(`${campo.units ?? ""} ${t}`)) return null;
    return { id, titulo, unidad: campo.units ?? "", descripcion: String(campo.description ?? "").slice(0, 160) };
  } catch { return null; }
}

async function resolver(c, elegidas) {
  const candidatos = [elegidas[c.clave]?.id, c.preferido].filter(Boolean);
  for (const id of candidatos) { const ok = await probar(id, c); if (ok) return ok; }
  const r = await pedir("/search/", { q: c.buscar, limit: "40" });
  const limite = Date.now() - 500 * 86400000; // la serie debe estar razonablemente actualizada
  for (const it of r.data ?? []) {
    const id = it.field?.id ?? it.id;
    if (!id || candidatos.includes(id)) continue;
    const fin = Date.parse(it.field?.time_index_end ?? "");
    if (Number.isFinite(fin) && fin < limite) continue;
    const ok = await probar(id, c);
    if (ok) return ok;
    await dormir(150);
  }
  return null;
}

async function bajar(id) {
  const base = { ids: id, limit: "1000", metadata: "full", sort: "asc" };
  let j = await pedir("/series/", { ...base, limit: "1" });
  let frec = frecDe(j.meta?.[0]?.frequency);
  const extra = frec === "dia" ? { collapse: "month", collapse_aggregation: "end_of_period" } : {};
  if (frec === "dia") frec = "mes";
  const filas = [];
  for (let start = 0; ; start += 1000) {
    j = await pedir("/series/", { ...base, ...extra, start: String(start) });
    const datos = j.data ?? [];
    filas.push(...datos);
    if (datos.length < 1000) break;
    await dormir(200);
  }
  const campo = j.meta?.[1]?.field ?? {}, dataset = j.meta?.[1]?.dataset ?? {};
  const puntos = filas.filter((f) => typeof f[1] === "number").map((f) => ({ x: etiqueta(f[0], frec), y: Math.round(f[1] * 10000) / 10000 }));
  return { frec, fuente: dataset.source ?? dataset.title ?? "", puntos, unidadApi: campo.units ?? "" };
}

try {
  const config = JSON.parse(await readFile("config/series.json", "utf8"));
  let elegidas = {};
  try { elegidas = JSON.parse(await readFile("config/series-elegidas.json", "utf8")); } catch {}
  await mkdir("data/series", { recursive: true });
  const nuevas = { ...elegidas };
  for (const c of config) {
    try {
      const sel = await resolver(c, elegidas);
      if (!sel) {
        console.log(`⚠ ${c.clave}: no se encontró una serie que coincida; se omite.`);
        await unlink(`data/series/${c.clave}.json`).catch(() => {}); // que no quede una serie vieja o equivocada
        delete nuevas[c.clave];
        continue;
      }
      const d = await bajar(sel.id);
      await writeFile(`data/series/${c.clave}.json`, JSON.stringify({ clave: c.clave, id: sel.id, titulo: sel.titulo, ...d }));
      nuevas[c.clave] = { id: sel.id, titulo: sel.titulo, unidad: sel.unidad, descripcion: sel.descripcion };
      console.log(`✔ ${c.clave} ← ${sel.id} «${sel.titulo}» [${sel.unidad}] ${d.puntos.length} datos, ${d.frec}${sel.descripcion ? `\n     ${sel.descripcion}` : ""}`);
    } catch (e) { console.log(`⚠ ${c.clave}: ${e.message}`); }
    await dormir(250);
  }
  if (JSON.stringify(nuevas) !== JSON.stringify(elegidas)) await writeFile("config/series-elegidas.json", JSON.stringify(nuevas, null, 2));
} catch (e) {
  console.log(`⚠ No se pudieron actualizar las series de datos.gob.ar: ${e.message}`);
}
