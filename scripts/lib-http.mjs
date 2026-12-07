// Utilidades compartidas por los programas que descargan datos.
import { mkdir, writeFile } from "node:fs/promises";

export const HOY = new Date();
export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
export const iso = (d) => d.toISOString().slice(0, 10);
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export async function pedirJSON(url, { intentos = 4, headers = {} } = {}) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json", ...headers } });
      if (res.ok) return await res.json();
      if (res.status === 429 || res.status >= 500) { await dormir(1000 * 2 ** i); continue; }
      throw new Error(`HTTP ${res.status}`);
    } catch (e) {
      if (i === intentos) throw e;
      await dormir(1000 * 2 ** i);
    }
  }
}

export function etiqueta(f, frec) {
  const [a, m, d] = f.slice(0, 10).split("-").map(Number);
  if (frec === "año") return String(a);
  if (frec === "semestre") return `${m <= 6 ? 1 : 2}.º sem. ${a}`;
  if (frec === "trimestre") return `${Math.floor((m - 1) / 3) + 1}.º trim. ${a}`;
  if (frec === "dia") return `${d} ${MES[m - 1]} ${a}`;
  return `${MES[m - 1]} ${a}`;
}

// filas: [{f:"YYYY-MM-DD", y:número}] en orden ascendente. Guarda data/series/<clave>.json (+ _diario si es una serie diaria).
export async function guardarSerie({ clave, id, titulo, fuenteTexto, origen, unidadApi, frecOriginal, filas }) {
  const hasta = iso(HOY);
  const f = filas.filter((p) => Number.isFinite(p.y) && p.f.slice(0, 10) <= hasta).map((p) => ({ f: p.f.slice(0, 10), y: p.y }));
  if (!f.length) throw new Error("sin datos");
  let base = f, frec = frecOriginal;
  if (frecOriginal === "dia") { // para el gráfico histórico: último valor de cada mes
    const m = new Map(); for (const p of f) m.set(p.f.slice(0, 7), p);
    base = [...m.values()]; frec = "mes";
  }
  const puntos = base.map((p) => ({ x: etiqueta(p.f, frec), y: Math.round(p.y * 10000) / 10000 }));
  await mkdir("data/series", { recursive: true });
  await writeFile(`data/series/${clave}.json`, JSON.stringify({ clave, id, titulo, origen, fuenteTexto, frec, frecOriginal, ultima: f[f.length - 1].f, unidadApi, puntos }));
  if (frecOriginal === "dia" && f.length > 30) {
    const corte = iso(new Date(HOY - 800 * 86400000));
    const diarios = f.filter((p) => p.f >= corte).map((p) => ({ x: etiqueta(p.f, "dia"), y: Math.round(p.y * 10000) / 10000, f: p.f }));
    await writeFile(`data/series/${clave}_diario.json`, JSON.stringify({ clave, id, frec: "dia", unidadApi, puntos: diarios }));
  }
  return { n: puntos.length, ultima: f[f.length - 1].f, frec };
}
