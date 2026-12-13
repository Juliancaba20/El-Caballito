"use client";

import { useEffect, useMemo, useState } from "react";
import { Grafico } from "./grafico";
import { comparar, MAXIMO_SERIES, type SerieElegida } from "@/lib/comparar";
import type { Frecuencia, Unidad } from "@/lib/formato";

type Curada = { clave: string; nombre: string; unidad: string; frec: string; fuente: string };
type Resultado = { id: string; titulo: string; unidad: string; frecuencia: string; desde: string; hasta: string; fuente: string };

function unidadDe(txt: string): Unidad {
  const t = txt.toLowerCase();
  if (/porcentaje|%|variaci/.test(t)) return "%";
  if (/millones/.test(t) && /pesos/.test(t)) return "pesosM";
  if (/millones/.test(t) && /(dólar|dolar|usd|u\$s)/.test(t)) return "usd";
  if (/pesos/.test(t)) return "$";
  return "num";
}

const boton = "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors";

export function BuscadorSeries() {
  const [pestaña, setPestaña] = useState<"sitio" | "datosgob">("sitio");
  const [curadas, setCuradas] = useState<Curada[] | null>(null);
  const [filtro, setFiltro] = useState("");
  const [q, setQ] = useState("");
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [elegidas, setElegidas] = useState<SerieElegida[]>([]);
  const [baseCien, setBaseCien] = useState(false);
  const [estado, setEstado] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { fetch("/api/series/curadas").then((r) => r.json()).then((j) => setCuradas(j.series)).catch(() => setError("No se pudo cargar la lista de series del sitio.")); }, []);

  const frecElegida = elegidas[0]?.frec;
  const visibles = useMemo(() => (curadas ?? []).filter((c) => c.nombre.toLowerCase().includes(filtro.toLowerCase()) && (!frecElegida || c.frec === frecElegida)), [curadas, filtro, frecElegida]);

  async function agregar(carga: () => Promise<SerieElegida>, clave: string) {
    if (elegidas.some((s) => s.clave === clave)) return;
    if (elegidas.length >= MAXIMO_SERIES) { setError(`Puede comparar hasta ${MAXIMO_SERIES} series a la vez. Quite alguna para agregar otra.`); return; }
    setEstado("Cargando la serie…"); setError("");
    try { const s = await carga(); setElegidas((e) => [...e, s]); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo cargar la serie."); }
    setEstado("");
  }
  const agregarCurada = (c: Curada) => agregar(async () => {
    const r = await fetch(`/api/series/curadas?clave=${encodeURIComponent(c.clave)}`); const j = await r.json();
    if (!r.ok) throw new Error(j.error); return { ...j, unidad: j.unidad as Unidad, frec: j.frec as Frecuencia };
  }, c.clave);
  const agregarBuscada = (r: Resultado) => agregar(async () => {
    const res = await fetch(`/api/series/datos?id=${encodeURIComponent(r.id)}`); const j = await res.json();
    if (!res.ok) throw new Error(j.error);
    return { clave: r.id, nombre: j.titulo, unidad: unidadDe(j.unidad), unidadTexto: j.unidad, frec: j.frec, fuente: `${j.fuente} · Datos Argentina (datos.gob.ar)`, puntos: j.puntos };
  }, r.id);

  async function buscar() {
    if (q.trim().length < 2) return;
    setEstado("Buscando…"); setError(""); setResultados(null);
    try { const r = await fetch(`/api/series/buscar?q=${encodeURIComponent(q.trim())}`); const j = await r.json(); if (!r.ok) throw new Error(j.error); setResultados(j.resultados); }
    catch (e) { setError(e instanceof Error ? e.message : "Error al buscar."); }
    setEstado("");
  }

  const resultado = useMemo(() => comparar(elegidas, { baseCien }), [elegidas, baseCien]);
  const lista = "max-h-[60vh] divide-y divide-line overflow-y-auto border-y border-line";

  return (
    <div className="mt-8">
      <div className="grid gap-10 xl:grid-cols-[minmax(0,28rem)_1fr]">
        <div className="min-w-0">
          <div role="tablist" aria-label="Origen de las series" className="flex gap-2">
            {([["sitio", "Series del sitio"], ["datosgob", "Buscar en datos.gob.ar"]] as const).map(([id, txt]) => (
              <button key={id} type="button" role="tab" aria-selected={pestaña === id} onClick={() => setPestaña(id)}
                className={`${boton} ${pestaña === id ? "border-sky-strong bg-sky-strong text-on-sky" : "border-line text-muted hover:bg-sky-soft"}`}>{txt}</button>
            ))}
          </div>

          {pestaña === "sitio" ? (
            <div className="mt-4">
              <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Filtrar: dólar, inflación, salario…" aria-label="Filtrar series del sitio" className="w-full rounded-lg border border-line bg-bg px-4 py-2.5 text-ink placeholder:text-muted" />
              {frecElegida && <p className="mt-2 text-xs text-muted">Se muestran solo las series de la misma frecuencia que las elegidas ({frecElegida === "mes" ? "mensuales" : frecElegida === "dia" ? "diarias" : frecElegida === "trimestre" ? "trimestrales" : frecElegida === "semestre" ? "semestrales" : "anuales"}). Quite las series elegidas para ver todas.</p>}
              <ul className={`mt-3 ${lista}`}>
                {!curadas && <li className="py-3 text-muted">Cargando…</li>}
                {visibles.map((c) => (
                  <li key={c.clave}>
                    <button type="button" onClick={() => agregarCurada(c)} disabled={elegidas.some((s) => s.clave === c.clave)} className="w-full py-2.5 text-left hover:text-sky-strong disabled:opacity-50">
                      <span className="block text-sm font-medium">{c.nombre}</span>
                      <span className="block text-xs text-muted">{c.fuente}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="mt-4">
              <div className="flex gap-3">
                <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && buscar()} placeholder="Ej.: producción de acero, exportaciones de soja"
                  aria-label="Buscar series en datos.gob.ar" className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-4 py-2.5 text-ink placeholder:text-muted" />
                <button type="button" onClick={buscar} className="rounded-lg bg-sky-strong px-5 py-2.5 font-medium text-on-sky">Buscar</button>
              </div>
              {resultados && (
                <ul className={`mt-3 ${lista}`}>
                  {resultados.length === 0 && <li className="py-3 text-muted">No se encontraron series.</li>}
                  {resultados.map((r) => (
                    <li key={r.id}>
                      <button type="button" onClick={() => agregarBuscada(r)} disabled={elegidas.some((s) => s.clave === r.id)} className="w-full py-2.5 text-left hover:text-sky-strong disabled:opacity-50">
                        <span className="block text-sm font-medium">{r.titulo}</span>
                        <span className="block text-xs text-muted">{[r.unidad, r.fuente, r.hasta && `hasta ${r.hasta.slice(0, 7)}`].filter(Boolean).join(" · ")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <h2 className="text-xl font-semibold">Su comparación</h2>
          <p className="mt-1 text-sm text-muted">Elija hasta {MAXIMO_SERIES} series, de la misma frecuencia, para verlas en un mismo gráfico. Pueden ser de organismos distintos.</p>
          <p className="mt-2 text-sm" role="status" aria-live="polite">{estado}</p>
          {error && <p role="alert" className="mt-2 rounded-lg bg-sky-soft p-3 text-sm">{error}</p>}

          {elegidas.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Series elegidas">
              {elegidas.map((s) => (
                <li key={s.clave} className="flex items-center gap-2 rounded-full border border-line py-1 pl-3 pr-1 text-sm">
                  <span>{s.nombre}</span>
                  <button type="button" aria-label={`Quitar ${s.nombre}`} onClick={() => { setElegidas((e) => e.filter((x) => x.clave !== s.clave)); setError(""); }} className="rounded-full px-2 py-0.5 text-muted hover:bg-sky-soft">✕</button>
                </li>
              ))}
            </ul>
          )}

          {elegidas.length === 0 ? (
            <p className="mt-6 text-muted">Todavía no eligió ninguna serie.</p>
          ) : "error" in resultado ? (
            <p className="mt-6 rounded-lg bg-sky-soft p-4" role="alert">{resultado.error}</p>
          ) : (
            <div className="mt-4">
              {elegidas.length > 1 && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={resultado.baseCien} disabled={!!resultado.aviso} onChange={(e) => setBaseCien(e.target.checked)} />
                  Mostrar como índice (el primer período en común vale 100)
                </label>
              )}
              {resultado.aviso && <p className="mt-2 text-sm text-muted">{resultado.aviso}</p>}
              <p className="mt-3 text-sm text-muted">{resultado.vista.grafico}</p>
              <div className="mt-4"><Grafico key={elegidas.map((s) => s.clave).join("|") + resultado.baseCien} vista={resultado.vista} /></div>
              <p className="mt-4 text-xs text-muted">Fuente: {resultado.vista.fuente}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
