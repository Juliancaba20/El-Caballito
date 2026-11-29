"use client";

import { useState } from "react";
import { formato, type Vista } from "@/lib/formato";

const ESTILOS = [
  { color: "var(--sky)", dash: undefined },
  { color: "var(--ink)", dash: undefined },
  { color: "var(--muted)", dash: "6 5" },
  { color: "var(--muted)", dash: "2 4" },
];

function ticksBonitos(min: number, max: number, n = 4): number[] {
  const paso0 = (max - min || 1) / n;
  const mag = 10 ** Math.floor(Math.log10(paso0));
  const norm = paso0 / mag;
  const paso = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let v = Math.floor(min / paso) * paso; v <= max + paso * 0.001; v += paso) out.push(Math.round(v / paso) * paso);
  return out;
}

function Lineas({ vista }: { vista: Vista }) {
  const series = vista.series ?? [];
  const n = Math.max(...series.map((s) => s.puntos.length));
  const [sel, setSel] = useState<number | null>(null);
  const W = 720, H = 300, L = 64, R = 14, T = 14, B = 30;
  const todos = series.flatMap((s) => s.puntos.map((p) => p.y));
  const ticks = ticksBonitos(Math.min(0, ...todos), Math.max(...todos));
  const min = ticks[0];
  const max = ticks[ticks.length - 1] || 1;
  const sx = (i: number, len: number) => L + (len <= 1 ? 0 : (i * (W - L - R)) / (len - 1));
  const sy = (v: number) => T + (1 - (v - min) / (max - min || 1)) * (H - T - B);
  const idx = sel ?? n - 1;
  const base = series[0].puntos;

  function mover(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setSel(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
  }

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={vista.titulo} className="w-full touch-pan-y" onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setSel(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke="var(--line)" strokeWidth={t === 0 ? 1.5 : 1} />
            <text x={L - 8} y={sy(t) + 4} fontSize={11} textAnchor="end" fill="var(--muted)">{formato(t, vista.unidad).replace(" millones", " M")}</text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((k) => {
          const i = Math.round(k * (base.length - 1));
          return <text key={k} x={sx(i, base.length)} y={H - 8} fontSize={11} textAnchor={k === 0 ? "start" : k === 1 ? "end" : "middle"} fill="var(--muted)">{base[i].x}</text>;
        })}
        {series.map((s, k) => (
          <path key={s.nombre} fill="none" stroke={ESTILOS[k].color} strokeDasharray={ESTILOS[k].dash} strokeWidth={2.5} strokeLinejoin="round"
            d={s.puntos.map((p, i) => `${i ? "L" : "M"}${sx(i, s.puntos.length).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ")} />
        ))}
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
      <p className="mt-1 text-xs text-muted">Pase el dedo o el mouse sobre el gráfico para ver otros momentos.</p>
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
        <li key={x.nombre} className="grid gap-1 md:grid-cols-[minmax(0,15rem)_1fr_6.5rem] md:items-center md:gap-4">
          <span className="text-sm">{x.nombre}</span>
          <span className="relative block h-3 rounded-full bg-sky-soft" aria-hidden>
            <span className="absolute inset-y-0 rounded-full" style={{
              background: x.valor < 0 ? "var(--muted)" : "var(--sky)",
              left: `${x.valor < 0 ? cero - (-x.valor / total) * 100 : cero}%`,
              width: `${(Math.abs(x.valor) / total) * 100}%`,
            }} />
            {neg > 0 && <span className="absolute inset-y-[-3px] w-px bg-ink" style={{ left: `${cero}%` }} />}
          </span>
          <strong className="text-sm font-semibold md:text-right">{formato(x.valor, vista.unidad)}</strong>
        </li>
      ))}
    </ul>
  );
}

export function Grafico({ vista }: { vista: Vista }) {
  return vista.tipo === "barras" ? <Barras vista={vista} /> : <Lineas vista={vista} />;
}
