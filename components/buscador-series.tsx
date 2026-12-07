"use client";

import { useState } from "react";
import { Grafico } from "./grafico";
import type { Unidad, Vista } from "@/lib/formato";

type Resultado = { id: string; titulo: string; unidad: string; frecuencia: string; desde: string; hasta: string; fuente: string };
type Serie = { id: string; titulo: string; unidad: string; frec: Vista["frec"]; fuente: string; puntos: { x: string; y: number }[] };

function unidadDe(txt: string): Unidad {
  const t = txt.toLowerCase();
  if (/porcentaje|%|variaci/.test(t)) return "%";
  if (/millones/.test(t) && /pesos/.test(t)) return "pesosM";
  if (/millones/.test(t) && /(dólar|dolar|usd|u\$s)/.test(t)) return "usd";
  if (/pesos/.test(t)) return "$";
  return "num";
}

export function BuscadorSeries() {
  const [q, setQ] = useState("");
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [serie, setSerie] = useState<Serie | null>(null);
  const [estado, setEstado] = useState<"" | "buscando" | "cargando">("");
  const [error, setError] = useState("");

  async function buscar() {
    if (q.trim().length < 2) return;
    setEstado("buscando"); setError(""); setSerie(null);
    try {
      const r = await fetch(`/api/series/buscar?q=${encodeURIComponent(q.trim())}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setResultados(j.resultados);
    } catch (e) { setError(e instanceof Error ? e.message : "Error al buscar."); }
    setEstado("");
  }

  async function abrir(id: string) {
    setEstado("cargando"); setError("");
    try {
      const r = await fetch(`/api/series/datos?id=${encodeURIComponent(id)}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setSerie(j);
    } catch (e) { setError(e instanceof Error ? e.message : "Error al cargar la serie."); }
    setEstado("");
  }

  const vista: Vista | null = serie && serie.puntos.length > 1 ? {
    id: serie.id, seccion: "explorador", titulo: serie.titulo, grafico: `${serie.titulo}${serie.unidad ? ` (${serie.unidad})` : ""} en función del tiempo`,
    frase: `Último dato: ${serie.puntos[serie.puntos.length - 1].x}.`, unidad: unidadDe(serie.unidad), tipo: "lineas", frec: serie.frec,
    series: [{ nombre: serie.titulo, puntos: serie.puntos }],
  } : null;

  return (
    <div className="mt-8">
      <div className="flex max-w-3xl gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && buscar()} placeholder="Ej.: tipo de cambio, reservas, salario mínimo, producción de acero"
          aria-label="Buscar series" className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-4 py-3 text-ink placeholder:text-muted" />
        <button type="button" onClick={buscar} className="rounded-lg bg-sky-strong px-5 py-3 font-medium text-on-sky">Buscar</button>
      </div>
      {estado && <p className="mt-4 text-muted">{estado === "buscando" ? "Buscando…" : "Cargando la serie…"}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-sky-soft p-4">{error}</p>}

      <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,26rem)_1fr]">
        {resultados && (
          <ul className="max-h-[70vh] divide-y divide-line overflow-y-auto border-y border-line">
            {resultados.length === 0 && <li className="py-4 text-muted">No se encontraron series.</li>}
            {resultados.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => abrir(r.id)} className={`w-full py-3 text-left hover:text-sky-strong ${serie?.id === r.id ? "text-sky-strong" : ""}`}>
                  <span className="block font-medium">{r.titulo}</span>
                  <span className="block text-xs text-muted">{[r.unidad, r.fuente, r.hasta && `hasta ${r.hasta.slice(0, 7)}`].filter(Boolean).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="min-w-0">
          {vista ? (
            <article>
              <h2 className="text-2xl font-semibold tracking-tight">{vista.titulo}</h2>
              <p className="mt-1 text-sm text-muted">{vista.grafico}</p>
              <p className="mt-4 text-lg">{vista.frase}</p>
              <div className="mt-5"><Grafico vista={vista} /></div>
              <p className="mt-4 text-xs text-muted">Fuente: {serie?.fuente} · Datos Argentina (datos.gob.ar)</p>
            </article>
          ) : (!resultados && <p className="text-muted">Escriba un tema y elija una serie de la lista para ver su gráfico.</p>)}
        </div>
      </div>
    </div>
  );
}
