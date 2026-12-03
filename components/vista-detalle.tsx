import { Grafico } from "./grafico";
import type { Vista } from "@/lib/formato";

export function VistaDetalle({ v }: { v: Vista }) {
  return (
    <article className={`min-w-0 border-t border-line py-8 ${v.tipo === "mapa" ? "xl:col-span-2 3xl:col-span-3" : ""}`}>
      <h2 className="text-2xl font-semibold tracking-tight">{v.titulo}</h2>
      <p className="mt-1 text-sm text-muted">{v.grafico}</p>
      <p className="mt-4 text-lg text-ink">{v.frase}</p>
      <div className="mt-5"><Grafico vista={v} /></div>
      {v.fuente && <p className="mt-4 text-xs text-muted">Fuente: {v.fuente}</p>}
    </article>
  );
}
