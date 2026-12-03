"use client";

import { useEffect, useId, useRef, useState } from "react";
import { formato, type Frecuencia, type Vista } from "@/lib/formato";
import { Mapa } from "./mapa";

const ESTILOS = [
  { color: "var(--sky)", dash: undefined },
  { color: "var(--ink)", dash: undefined },
  { color: "var(--muted)", dash: "6 5" },
  { color: "var(--muted)", dash: "2 4" },
];
const POR_AÑO: Record<Frecuencia, number> = { dia: 365, mes: 12, trimestre: 4, semestre: 2, año: 1 };
const RANGOS = [{ txt: "Todo", años: 0 }, { txt: "10 años", años: 10 }, { txt: "5 años", años: 5 }, { txt: "2 años", años: 2 }];

// Marcas "redondas" que SIEMPRE cubren todo el rango de los datos (el último valor nunca queda por encima de la última marca).
function marcas(min: number, max: number, n = 4): number[] {
  if (!(max > min)) max = min + 1;
  const paso0 = (max - min) / n;
  const mag = 10 ** Math.floor(Math.log10(paso0));
  const norm = paso0 / mag;
  const paso = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const ini = Math.floor(min / paso + 1e-9) * paso;
  const out: number[] = [];
  for (let i = 0; i < 60; i++) {
    const v = Number((ini + paso * i).toFixed(10));
    out.push(v);
    if (v >= max - paso * 1e-9) break;
  }
  return out;
}

function useAncho<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(720);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(280, Math.round(el.clientWidth))));
    ro.observe(el);
    setW(Math.max(280, Math.round(el.clientWidth)));
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function Lineas({ vista }: { vista: Vista }) {
  const id = useId();
  const [ref, W] = useAncho<HTMLDivElement>();
  const frec = vista.frec ?? "mes";
  const total = Math.max(...(vista.series ?? []).map((s) => s.puntos.length));
  const [rango, setRango] = useState(total > 20 * POR_AÑO[frec] && frec !== "dia" ? 1 : 0); // más de 20 años: arranca en los últimos 10
  const [sel, setSel] = useState<number | null>(null);
  const rangos = RANGOS.filter((r) => r.años === 0 || r.años * POR_AÑO[frec] < total);
  const años = RANGOS[rango]?.años ?? 0;
  const n = años ? años * POR_AÑO[frec] : Infinity;
  // Todo se recalcula a partir de lo que se ve: si aparece un dato enorme, el eje se ajusta solo.
  const series = (vista.series ?? []).map((s) => ({ ...s, puntos: s.puntos.slice(-n) }));
  const len = Math.max(...series.map((s) => s.puntos.length));
  const todos = series.flatMap((s) => s.puntos.map((p) => p.y));
  const ticks = marcas(Math.min(0, ...todos), Math.max(0, ...todos));
  const min = ticks[0], max = ticks[ticks.length - 1];
  const etiquetasY = ticks.map((t) => formato(t, vista.unidad).replace(" millones", " M").replace(" billones", " bill."));
  const H = Math.round(Math.min(380, Math.max(240, W * 0.4)));
  const L = Math.min(130, Math.max(46, Math.max(...etiquetasY.map((e) => e.length)) * 6.6 + 14)), R = 16, T = 14, B = 30;
  const sx = (i: number, l: number) => L + (l <= 1 ? 0 : (i * (W - L - R)) / (l - 1));
  const sy = (v: number) => T + (1 - (v - min) / (max - min || 1)) * (H - T - B);
  const idx = Math.min(sel ?? len - 1, len - 1);
  const base = series[0].puntos;

  function mover(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setSel(Math.max(0, Math.min(len - 1, Math.round(((px - L) / (W - L - R)) * (len - 1)))));
  }

  return (
    <div ref={ref}>
      {rangos.length > 1 && (
        <div role="group" aria-label="Período mostrado" className="mb-3 flex flex-wrap gap-2">
          {rangos.map((r) => {
            const i = RANGOS.indexOf(r);
            return (
              <button key={r.txt} type="button" aria-pressed={rango === i} onClick={() => { setRango(i); setSel(null); }}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${rango === i ? "border-sky bg-sky text-on-sky" : "border-line text-muted hover:bg-sky-soft"}`}>
                {r.txt}
              </button>
            );
          })}
        </div>
      )}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={vista.grafico} className="block max-w-full touch-pan-y"
        onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setSel(null)}>
        <defs><clipPath id={id}><rect x={L} y={T - 3} width={W - L - R} height={H - T - B + 6} /></clipPath></defs>
        {ticks.map((t, i) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke="var(--line)" strokeWidth={t === 0 ? 1.5 : 1} />
            <text x={L - 8} y={sy(t) + 4} fontSize={11} textAnchor="end" fill="var(--muted)">{etiquetasY[i]}</text>
          </g>
        ))}
        {(W < 560 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((k) => {
          const i = Math.round(k * (base.length - 1));
          return <text key={k} x={sx(i, base.length)} y={H - 8} fontSize={11} textAnchor={k === 0 ? "start" : k === 1 ? "end" : "middle"} fill="var(--muted)">{base[i].x}</text>;
        })}
        <g clipPath={`url(#${id})`}>
          {series.map((s, k) => (
            <path key={s.nombre} fill="none" stroke={ESTILOS[k].color} strokeDasharray={ESTILOS[k].dash} strokeWidth={2.5} strokeLinejoin="round"
              d={s.puntos.map((p, i) => `${i ? "L" : "M"}${sx(i, s.puntos.length).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ")} />
          ))}
        </g>
        {series.map((s, k) => s.puntos[idx] && (
          <circle key={s.nombre} cx={sx(idx, s.puntos.length)} cy={sy(s.puntos[idx].y)} r={5} fill="var(--bg)" stroke={ESTILOS[k].color} strokeWidth={2.5} />
        ))}
      </svg>
      <ul className="mt-3 space-y-1 text-sm" aria-live="polite">
        {series.map((s, k) => {
          const p = s.puntos[Math.min(idx, s.puntos.length - 1)];
          return (
            <li key={s.nombre} className="flex flex-wrap items-baseline gap-x-3">
              <span aria-hidden className="inline-block h-0.5 w-6 self-center" style={{ background: ESTILOS[k].color }} />
              <span className="text-muted">{s.nombre}</span>
              <strong className="font-semibold">{formato(p.y, vista.unidad)}</strong>
              <span className="text-muted">({p.x}{p.prov ? ", dato provisorio" : ""})</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Barras({ vista }: { vista: Vista }) {
  const b = vista.barras ?? [];
  const pos = Math.max(0, ...b.map((x) => x.valor));
  const neg = Math.max(0, ...b.map((x) => -x.valor));
  const total = pos + neg || 1;
  const cero = (neg / total) * 100;
  return (
    <ul className="space-y-3">
      {b.map((x) => (
        <li key={x.nombre} className="grid gap-1 md:grid-cols-[minmax(0,14rem)_1fr_7rem] md:items-center md:gap-4">
          <span className="text-sm">{x.nombre}</span>
          <span className="relative block h-3 overflow-hidden rounded-full bg-sky-soft" aria-hidden>
            <span className="absolute inset-y-0 rounded-full" style={{
              background: x.valor < 0 ? "var(--muted)" : "var(--sky)",
              left: `${x.valor < 0 ? cero - (-x.valor / total) * 100 : cero}%`,
              width: `${(Math.abs(x.valor) / total) * 100}%`,
            }} />
            {neg > 0 && <span className="absolute inset-y-0 w-px bg-ink" style={{ left: `${cero}%` }} />}
          </span>
          <strong className="text-sm font-semibold md:text-right">{formato(x.valor, vista.unidad)}</strong>
        </li>
      ))}
    </ul>
  );
}

export function Grafico({ vista }: { vista: Vista }) {
  if (vista.tipo === "mapa") return <Mapa vista={vista} />;
  return vista.tipo === "barras" ? <Barras vista={vista} /> : <Lineas vista={vista} />;
}
