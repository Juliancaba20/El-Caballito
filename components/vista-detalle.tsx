import { Grafico } from "./grafico";
import type { Vista } from "@/lib/formato";

export function VistaDetalle({ v }: { v: Vista }) {
  return (
    <article className="py-10">
      <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">{v.titulo}</h2>
      <p className="mt-3 max-w-3xl text-xl text-ink">{v.frase}</p>
      <div className="mt-6"><Grafico vista={v} /></div>
      <p className="mt-6 max-w-3xl border-l-2 border-sky pl-4 text-muted">
        <strong className="font-semibold text-ink">Cómo leerlo: </strong>{v.lectura}
      </p>
    </article>
  );
}
