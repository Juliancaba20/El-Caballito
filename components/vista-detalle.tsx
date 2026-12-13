import { Grafico } from "./grafico";
import { UltimoDato } from "./ultimo-dato";
import type { Vista } from "@/lib/formato";

export function VistaDetalle({ v }: { v: Vista }) {
  const noOficial = /no oficial/i.test(v.fuente ?? "");
  return (
    <article className={`min-w-0 border-t border-line py-8 ${v.tipo === "mapa" ? "xl:col-span-2 3xl:col-span-3" : ""}`}>
      {v.combina && v.combina.length > 1 && (
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Combina datos de: {v.combina.join(" + ")}</p>
      )}
      <h2 className="text-2xl font-semibold tracking-tight">{v.titulo}</h2>
      <p className="mt-1 text-sm text-muted">{v.grafico}</p>
      <p className="mt-4 text-lg text-ink">{v.frase}</p>
      {v.ultimoDato && <UltimoDato iso={v.ultimoDato} frec={v.frec ?? "mes"} />}
      <div className="mt-5"><Grafico vista={v} /></div>
      {v.fuente && (
        <p className="mt-4 text-xs text-muted">
          Fuente: {v.fuente}
          {noOficial && <span className="ml-2 rounded-full border border-line px-2 py-0.5 font-medium text-ink">Fuente no oficial</span>}
        </p>
      )}
    </article>
  );
}
