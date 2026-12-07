"use client";

import { useEffect, useMemo, useState } from "react";
import { formato, type Vista } from "@/lib/formato";
import { PROVINCIAS } from "@/lib/provincias";

type Geo = { ancho: number; alto: number; items: { cod: string; nombre: string; prov?: string; d: string; bb: number[] }[] };
const CLASES = [16, 30, 45, 60, 75, 88, 100]; // % de celeste en cada tramo
const color = (c: number) => `color-mix(in srgb, var(--sky) ${CLASES[c]}%, var(--bg))`;

export function Mapa({ vista }: { vista: Vista }) {
  const [geo, setGeo] = useState<Geo | null>(null);
  const [falla, setFalla] = useState(false);
  const [ind, setInd] = useState(0);
  const [prov, setProv] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/geo/${vista.nivel}.json`).then((r) => r.json()).then(setGeo).catch(() => setFalla(true));
  }, [vista.nivel]);

  const indicador = vista.indicadores![ind];
  const valores = indicador.valores;

  // Se colorea por tramos con la misma cantidad de lugares en cada uno (así se distinguen aunque haya valores muy altos).
  const { clase, cortes, ranking } = useMemo(() => {
    const todos = Object.entries(valores).sort((a, b) => a[1] - b[1]);
    const n = todos.length;
    const clase = new Map<string, number>();
    const cortes: [number, number][] = CLASES.map(() => [Infinity, -Infinity]);
    todos.forEach(([cod, v], i) => {
      const c = Math.min(CLASES.length - 1, Math.floor((i / n) * CLASES.length));
      clase.set(cod, c);
      cortes[c] = [Math.min(cortes[c][0], v), Math.max(cortes[c][1], v)];
    });
    return { clase, cortes, ranking: [...todos].reverse() };
  }, [valores]);

  if (falla) return <p className="rounded-lg bg-sky-soft p-4">No se pudo cargar el mapa.</p>;
  if (!geo) return <p className="text-muted">Cargando mapa…</p>;

  const nombre = (cod: string) => geo.items.find((i) => i.cod === cod)?.nombre ?? cod;
  const visibles = vista.nivel === "departamentos" && prov ? geo.items.filter((i) => i.prov === prov) : geo.items;
  const enZona = vista.nivel === "departamentos" && prov;
  let vb = `0 0 ${geo.ancho} ${geo.alto}`;
  if (enZona && visibles.length) {
    const x0 = Math.min(...visibles.map((i) => i.bb[0])), y0 = Math.min(...visibles.map((i) => i.bb[1]));
    const x1 = Math.max(...visibles.map((i) => i.bb[2])), y1 = Math.max(...visibles.map((i) => i.bb[3]));
    const m = Math.max(x1 - x0, y1 - y0) * 0.04;
    vb = `${x0 - m} ${y0 - m} ${x1 - x0 + 2 * m} ${y1 - y0 + 2 * m}`;
  }
  const foco = hover ?? sel;
  const lista = enZona ? ranking.filter(([c]) => geo.items.find((i) => i.cod === c)?.prov === prov) : ranking;
  const puesto = foco ? ranking.findIndex(([c]) => c === foco) + 1 : 0;
  const orden = [...geo.items].sort((a, b) => Number(a.cod === foco) - Number(b.cod === foco)); // el señalado se dibuja último, para que su contorno no quede tapado

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <svg viewBox={vb} role="img" aria-label={vista.grafico} className="mx-auto max-h-[80vh] w-full" preserveAspectRatio="xMidYMin meet">
        <defs>
          <pattern id="sin-dato" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="var(--bg)" /><line x1="0" y1="0" x2="0" y2="6" stroke="var(--muted)" strokeWidth="1.5" />
          </pattern>
        </defs>
        {orden.map((it) => {
          const v = valores[it.cod];
          const oculto = enZona && it.prov !== prov;
          return (
            <path key={it.cod} d={it.d} fill={v === undefined ? "url(#sin-dato)" : color(clase.get(it.cod)!)}
              stroke={it.cod === foco ? "var(--ink)" : "var(--bg)"} strokeWidth={it.cod === foco ? 1.6 : vista.nivel === "provincias" ? 0.9 : 0.35} vectorEffect="non-scaling-stroke"
              opacity={oculto ? 0.12 : 1} style={{ pointerEvents: oculto ? "none" : "auto" }} onPointerEnter={() => setHover(it.cod)} onPointerLeave={() => setHover(null)} onClick={() => setSel(it.cod === sel ? null : it.cod)} className="cursor-pointer" />
          );
        })}
      </svg>

      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          {vista.indicadores!.length > 1 && vista.indicadores!.map((x, i) => (
            <button key={x.id} type="button" aria-pressed={ind === i} onClick={() => setInd(i)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${ind === i ? "border-sky-strong bg-sky-strong text-on-sky" : "border-line text-muted hover:bg-sky-soft"}`}>{x.titulo}</button>
          ))}
        </div>
        {vista.nivel === "departamentos" && (
          <label className="mt-4 block text-sm text-muted">Acercar a una provincia
            <select value={prov} onChange={(e) => { setProv(e.target.value); setSel(null); }} className="mt-1 block rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              <option value="">Todo el país</option>
              {Object.entries(PROVINCIAS).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
          </label>
        )}

        <div className="mt-5 min-h-[4.5rem]" aria-live="polite">
          {foco ? (
            <>
              <p className="text-lg font-semibold">{nombre(foco)}{vista.nivel === "departamentos" && geo.items.find((i) => i.cod === foco)?.prov ? ` (${PROVINCIAS[geo.items.find((i) => i.cod === foco)!.prov!]})` : ""}</p>
              <p className="text-3xl font-semibold text-sky-strong">{valores[foco] === undefined ? "Sin dato" : formato(valores[foco], indicador.unidad)}</p>
              {puesto > 0 && <p className="text-sm text-muted">Puesto {puesto} de {ranking.length}</p>}
            </>
          ) : <p className="text-muted">Pase el mouse o toque un lugar del mapa para ver su valor.</p>}
        </div>

        <div className="mt-4" aria-hidden>
          <div className="flex h-3 overflow-hidden rounded-full">{CLASES.map((_, c) => <span key={c} className="flex-1" style={{ background: color(c) }} />)}</div>
          <div className="mt-1 flex justify-between text-xs text-muted">
            <span>{formato(cortes[0][0], indicador.unidad)}</span><span>{formato(cortes[CLASES.length - 1][1], indicador.unidad)}</span>
          </div>
          <p className="mt-1 text-xs text-muted">Rayado: sin dato disponible.</p>
        </div>

        <h3 className="mt-6 text-sm font-semibold">{enZona ? `Departamentos de ${PROVINCIAS[prov]}` : vista.nivel === "provincias" ? "Todas las provincias" : "Todos los departamentos"}, de mayor a menor</h3>
        <ol className="mt-2 max-h-72 divide-y divide-line overflow-y-auto border-y border-line text-sm">
          {lista.map(([cod, v], i) => (
            <li key={cod}>
              <button type="button" onClick={() => setSel(cod === sel ? null : cod)} onPointerEnter={() => setHover(cod)} onPointerLeave={() => setHover(null)}
                className={`flex w-full items-baseline justify-between gap-3 px-1 py-1.5 text-left hover:text-sky-strong ${cod === sel ? "text-sky-strong" : ""}`}>
                <span><span className="inline-block w-8 text-muted">{i + 1}.</span>{nombre(cod)}</span>
                <strong className="font-semibold">{formato(v, indicador.unidad)}</strong>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
