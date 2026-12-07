"use client";

import { useMemo, useState } from "react";
import type { Columna, Fila } from "@/lib/datos";

const FECHA = /fecha|period|date|mes|anio|año|trimestre/i;
const IDENT = /(^id$|_id$|codigo|code|^anio$|^año$|^mes$)/i;
const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 2 });

export function Explorador({ columnas, filas }: { columnas: Columna[]; filas: Fila[] }) {
  const xCol = columnas.find((c) => FECHA.test(c.nombre))?.nombre ?? null;
  const numericas = columnas.filter((c) => c.tipo === "numero" && !IDENT.test(c.nombre));
  const categorias = columnas.filter((c) => c.tipo === "texto" && c.distintos !== null && c.distintos > 1 && c.nombre !== xCol);

  const [y, setY] = useState(numericas[0]?.nombre ?? "");
  const [cat, setCat] = useState<Record<string, string>>({});

  const visibles = useMemo(
    () => filas.filter((f) => Object.entries(cat).every(([k, v]) => !v || String(f[k]) === v)),
    [filas, cat],
  );
  const opciones = (col: string) => [...new Set(filas.map((f) => String(f[col])))].sort();

  const puntos = useMemo(() => {
    if (!xCol || !y) return [];
    return visibles
      .filter((f) => typeof f[y] === "number")
      .map((f) => ({ x: String(f[xCol]), v: f[y] as number }))
      .sort((a, b) => a.x.localeCompare(b.x));
  }, [visibles, xCol, y]);

  const W = 760, H = 280, P = 40;
  let camino = "";
  let min = 0, max = 1;
  if (puntos.length > 1) {
    min = Math.min(...puntos.map((p) => p.v));
    max = Math.max(...puntos.map((p) => p.v));
    const sx = (i: number) => P + (i * (W - P * 1.5)) / (puntos.length - 1);
    const sy = (v: number) => H - P - ((v - min) / (max - min || 1)) * (H - P * 1.6);
    camino = puntos.map((p, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)},${sy(p.v).toFixed(1)}`).join(" ");
  }

  const selector = "rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink";

  return (
    <div className="mt-10">
      <div className="flex flex-wrap gap-4">
        {numericas.length > 1 && (
          <label className="text-sm text-muted">
            Qué medir
            <select className={`${selector} mt-1 block`} value={y} onChange={(e) => setY(e.target.value)}>
              {numericas.map((c) => <option key={c.nombre}>{c.nombre}</option>)}
            </select>
          </label>
        )}
        {categorias.slice(0, 3).map((c) => (
          <label key={c.nombre} className="text-sm text-muted">
            {c.nombre}
            <select className={`${selector} mt-1 block`} value={cat[c.nombre] ?? ""} onChange={(e) => setCat({ ...cat, [c.nombre]: e.target.value })}>
              <option value="">Todos</option>
              {opciones(c.nombre).map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
      </div>

      {camino ? (
        <figure className="mt-8">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Evolución de ${y}`} className="w-full">
            <line x1={P} x2={W - P / 2} y1={H - P} y2={H - P} stroke="var(--line)" />
            <path d={camino} fill="none" stroke="var(--sky)" strokeWidth={2.5} strokeLinejoin="round" />
            <text x={P} y={16} fontSize={12} fill="var(--muted)">máx. {fmt(max)}</text>
            <text x={P} y={H - 12} fontSize={12} fill="var(--muted)">{puntos[0].x}</text>
            <text x={W - P / 2} y={H - 12} fontSize={12} textAnchor="end" fill="var(--muted)">{puntos[puntos.length - 1].x}</text>
            <text x={W - P / 2} y={16} fontSize={12} textAnchor="end" fill="var(--muted)">mín. {fmt(min)}</text>
          </svg>
          <figcaption className="mt-2 text-sm text-muted">Mostrando {puntos.length} datos de «{y}».</figcaption>
        </figure>
      ) : (
        <p className="mt-8 text-muted">Con estos filtros no hay suficientes datos para dibujar un gráfico.</p>
      )}

      <div className="mt-10 overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de datos (se desplaza horizontalmente)">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Primeras filas de la tabla seleccionada</caption>
          <thead>
            <tr className="border-b border-line text-muted">
              {columnas.map((c) => <th key={c.nombre} scope="col" className="whitespace-nowrap py-2 pr-6 font-medium">{c.nombre}</th>)}
            </tr>
          </thead>
          <tbody>
            {visibles.slice(0, 25).map((f, i) => (
              <tr key={i} className="border-b border-line">
                {columnas.map((c) => (
                  <td key={c.nombre} className="whitespace-nowrap py-2 pr-6">
                    {typeof f[c.nombre] === "number" ? fmt(f[c.nombre] as number) : String(f[c.nombre] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-muted">Se muestran las primeras 25 filas de {visibles.length}.</p>
      </div>
    </div>
  );
}
