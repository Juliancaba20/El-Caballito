// Descarga las series elegidas de la API de Series de Tiempo (datos.gob.ar) y las guarda en data/series/.
// No necesita token. Nunca interrumpe el resto del proceso: si algo falla, lo informa y sigue.
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";

const BASE = process.env.DATOS_GOB_BASE ?? "https://apis.datos.gob.ar/series/api";
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const HOY = new Date();
const ATRASO_DIAS = 150; // una serie con el último dato más viejo que esto se considera desactualizada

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

// Reglas de coincidencia sobre los datos descriptivos de una serie. Devuelve null si cumple, o el motivo del rechazo.
// "exigir" se busca en título y descripción de la SERIE; "excluir" y "exigirTitulo" solo en el título.
function evaluarCampo(campo, c) {
  const t = `${campo.title ?? ""} ${campo.description ?? ""}`, titulo = String(campo.title ?? campo.description ?? "");
  if (!new RegExp(c.exigir, "i").test(t)) return { motivo: "no coincide con el tema", tema: false };
  if (c.exigirTitulo && !new RegExp(c.exigirTitulo, "i").test(titulo)) return { motivo: `el nombre no incluye «${c.exigirTitulo}»`, tema: true };
  if (c.excluir && new RegExp(c.excluir, "i").test(titulo)) return { motivo: "nombre excluido", tema: true };
  if (c.exigirUnidad && campo.units !== undefined && !new RegExp(c.exigirUnidad, "i").test(`${campo.units} ${t}`)) return { motivo: `unidad no válida (${campo.units})`, tema: true };
  return null;
}

// Comprueba que un id existe, coincide con lo buscado Y tiene datos recientes. Devuelve {ok:true,...} o {ok:false, motivo, tema}.
async function probar(id, c) {
  let j;
  try { j = await pedir("/series/", { ids: id, limit: "1", sort: "desc", metadata: "full" }); } // el ÚLTIMO dato, no el primero
  catch { return { ok: false, motivo: "no existe o no responde", tema: false }; }
  const campo = j.meta?.[1]?.field ?? {};
  const m = evaluarCampo(campo, c);
  if (m) return { ok: false, ...m };
  const ultima = j.data?.[0]?.[0];
  if (!ultima) return { ok: false, motivo: "sin datos", tema: true };
  const fin = Date.parse(ultima);
  if (Number.isFinite(fin) && HOY - fin > (c.maxAtrasoDias ?? ATRASO_DIAS) * 86400000) return { ok: false, motivo: `desactualizada (último dato: ${String(ultima).slice(0, 10)})`, tema: true };
  return { ok: true, id, titulo: String(campo.title ?? campo.description ?? id), unidad: campo.units ?? "", descripcion: String(campo.description ?? "").slice(0, 160) };
}

// Prueba candidatas en orden y devuelve la primera que pasa los filtros Y trae datos suficientes.
async function resolver(c, elegidas, rechazos, usadas) {
  const vistos = new Set(usadas); // las series ya elegidas para otro tema no se reutilizan
  const aceptar = async (id, etiqueta) => {
    if (!id || vistos.has(id)) return null;
    vistos.add(id);
    const r = await probar(id, c);
    if (!r.ok) { rechazos.push({ txt: `${id}${etiqueta ? ` «${etiqueta}»` : ""} (${r.motivo})`, tema: r.tema }); return null; }
    try {
      const d = await bajar(r.id);
      if (d.puntos.length < (c.minPuntos ?? 6)) { rechazos.push({ txt: `${id} (solo ${d.puntos.length} datos)`, tema: true }); return null; }
      return { sel: r, datos: d };
    } catch (e) { rechazos.push({ txt: `${id} (error al descargar: ${e.message})`, tema: true }); return null; }
  };
  for (const id of [elegidas[c.clave]?.id, ...[].concat(c.preferido ?? [])]) { const ok = await aceptar(id); if (ok) return ok; }
  for (const q of [].concat(c.buscar)) {
    let r;
    try { r = await pedir("/search/", { q, limit: "60" }); } catch { continue; }
    for (const it of r.data ?? []) {
      const id = it.field?.id ?? it.id;
      if (!id || vistos.has(id)) continue;
      const campo = it.field ?? {};
      if (campo.title || campo.description) { // descarte rápido, sin consultar la serie
        const m = evaluarCampo(campo, c);
        if (m) { vistos.add(id); rechazos.push({ txt: `${id} «${campo.title ?? "?"}» (${m.motivo})`, tema: m.tema }); continue; }
      }
      const ok = await aceptar(id, campo.title);
      if (ok) return ok;
      await dormir(100);
    }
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
  const hasta = HOY.toISOString().slice(0, 7); // algunas series traen valores programados a futuro: no se muestran
  const puntos = filas.filter((f) => typeof f[1] === "number" && String(f[0]).slice(0, 7) <= hasta).map((f) => ({ x: etiqueta(f[0], frec), y: Math.round(f[1] * 10000) / 10000 }));
  return { frec, frecOriginal: extra.collapse ? "dia" : frec, fuente: dataset.source ?? dataset.title ?? "", puntos, unidadApi: campo.units ?? "" };
}

// Últimos ~2 años día a día (solo para series diarias marcadas con "diario": true).
async function bajarDiario(id) {
  const desde = new Date(HOY - 800 * 86400000).toISOString().slice(0, 10);
  const filas = [];
  for (let start = 0; ; start += 1000) {
    const j = await pedir("/series/", { ids: id, limit: "1000", sort: "asc", metadata: "none", start_date: desde, start: String(start) });
    const datos = j.data ?? [];
    filas.push(...datos);
    if (datos.length < 1000) break;
    await dormir(200);
  }
  const hasta = HOY.toISOString().slice(0, 10);
  return filas.filter((f) => typeof f[1] === "number" && String(f[0]).slice(0, 10) <= hasta).map((f) => ({ x: etiqueta(f[0], "dia"), y: Math.round(f[1] * 10000) / 10000, f: String(f[0]).slice(0, 10) }));
}

try {
  const config = JSON.parse(await readFile("config/series.json", "utf8"));
  let elegidas = {};
  try { elegidas = JSON.parse(await readFile("config/series-elegidas.json", "utf8")); } catch {}
  await mkdir("data/series", { recursive: true });
  const nuevas = { ...elegidas };
  const usadas = new Set();
  for (const c of config) {
    try {
      const rechazos = [];
      const res = await resolver(c, elegidas, rechazos, usadas);
      if (!res) {
        console.log(`⚠ ${c.clave}: no se encontró una serie que coincida; se omite.`);
        const delTema = rechazos.filter((r) => r.tema);
        if (!delTema.length) console.log(`     ninguna de las ${rechazos.length} candidatas trataba del tema buscado.`);
        for (const r of delTema.slice(0, 8)) console.log(`     descartada: ${r.txt}`);
        await unlink(`data/series/${c.clave}.json`).catch(() => {}); // que no quede una serie vieja o equivocada
        delete nuevas[c.clave];
        continue;
      }
      const { sel, datos: d } = res;
      usadas.add(sel.id);
      await writeFile(`data/series/${c.clave}.json`, JSON.stringify({ clave: c.clave, id: sel.id, titulo: sel.titulo, ...d }));
      nuevas[c.clave] = { id: sel.id, titulo: sel.titulo, unidad: sel.unidad, descripcion: sel.descripcion };
      if (c.diario) {
        await unlink(`data/series/${c.clave}_diario.json`).catch(() => {});
        if (d.frecOriginal === "dia") {
          const diarios = await bajarDiario(sel.id);
          if (diarios.length > 30) await writeFile(`data/series/${c.clave}_diario.json`, JSON.stringify({ clave: c.clave, id: sel.id, frec: "dia", unidadApi: d.unidadApi, puntos: diarios }));
        }
      }
      console.log(`✔ ${c.clave} ← ${sel.id} «${sel.titulo}» [${sel.unidad}] ${d.puntos.length} datos hasta ${d.puntos[d.puntos.length - 1]?.x}, ${d.frec}${sel.descripcion ? `\n     ${sel.descripcion}` : ""}`);
    } catch (e) { console.log(`⚠ ${c.clave}: ${e.message}`); }
    await dormir(250);
  }
  if (JSON.stringify(nuevas) !== JSON.stringify(elegidas)) await writeFile("config/series-elegidas.json", JSON.stringify(nuevas, null, 2));
} catch (e) {
  console.log(`⚠ No se pudieron actualizar las series de datos.gob.ar: ${e.message}`);
}
