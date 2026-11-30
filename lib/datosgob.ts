import { etiqueta, frecuenciaDe } from "./fechas";
import type { Frecuencia, Punto } from "./formato";

const BASE = process.env.DATOS_GOB_BASE ?? "https://apis.datos.gob.ar/series/api";
const ID_VALIDO = /^[A-Za-z0-9._-]{3,80}$/;

export const idValido = (id: string) => ID_VALIDO.test(id);

async function pedir(ruta: string, params: Record<string, string>) {
  const res = await fetch(`${BASE}${ruta}?${new URLSearchParams(params)}`, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`datos.gob.ar respondió ${res.status}`);
  return res.json();
}

export type ResultadoBusqueda = { id: string; titulo: string; unidad: string; frecuencia: string; desde: string; hasta: string; fuente: string };

export async function buscar(q: string): Promise<ResultadoBusqueda[]> {
  const j = await pedir("/search/", { q, limit: "25" });
  return (j.data ?? []).map((it: Record<string, any>) => ({
    id: String(it.field?.id ?? it.id ?? ""),
    titulo: String(it.field?.title ?? it.field?.description ?? it.title ?? ""),
    unidad: String(it.field?.units ?? ""),
    frecuencia: String(it.field?.frequency ?? ""),
    desde: String(it.field?.time_index_start ?? ""),
    hasta: String(it.field?.time_index_end ?? ""),
    fuente: String(it.dataset?.source ?? it.dataset?.title ?? ""),
  })).filter((r: ResultadoBusqueda) => r.id);
}

export type SerieCompleta = { id: string; titulo: string; unidad: string; frec: Frecuencia; fuente: string; puntos: Punto[] };

export async function serie(id: string): Promise<SerieCompleta> {
  const base = { ids: id, limit: "1000", metadata: "full", sort: "asc" };
  let j = await pedir("/series/", base);
  let frec = frecuenciaDe(j.meta?.[0]?.frequency);
  if (frec === "dia") {
    // Las series diarias se resumen por mes (último valor del mes) para que el gráfico sea legible.
    j = await pedir("/series/", { ...base, collapse: "month", collapse_aggregation: "end_of_period" });
    frec = "mes";
  }
  const campo = j.meta?.[1]?.field ?? {};
  const dataset = j.meta?.[1]?.dataset ?? {};
  const puntos: Punto[] = (j.data ?? [])
    .filter((f: unknown[]) => typeof f[1] === "number")
    .map((f: [string, number]) => ({ x: etiqueta(f[0], frec), y: Math.round(f[1] * 10000) / 10000 }));
  return { id, titulo: String(campo.title ?? campo.description ?? id), unidad: String(campo.units ?? ""), frec, fuente: String(dataset.source ?? dataset.title ?? "datos.gob.ar"), puntos };
}
