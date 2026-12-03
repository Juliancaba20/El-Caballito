import type { Metadata } from "next";
import { BuscadorSeries } from "@/components/buscador-series";

export const metadata: Metadata = { title: "Explorador de series" };

export default function Page() {
  return (
    <div className="pt-12">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Explorador de series</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">
        Los indicadores más importantes están en las secciones del sitio. Este buscador sirve para el resto: encuentre cualquier otra serie de Datos Argentina (datos.gob.ar) y vea su gráfico. Cada consulta queda guardada por un día, de modo que no se vuelve a pedir a la fuente.
      </p>
      <BuscadorSeries />
    </div>
  );
}
