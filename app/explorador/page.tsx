import type { Metadata } from "next";
import { BuscadorSeries } from "@/components/buscador-series";

export const metadata: Metadata = { title: "Comparador de series" };

export default function Page() {
  return (
    <div className="pt-12">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Comparador de series</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">
        Ponga en un mismo gráfico series de distintos organismos (Banco Central, INDEC, datos.gob.ar y más) para ver cómo se relacionan. Si tienen unidades distintas, se muestran como índice. También puede buscar cualquier otra serie de Datos Argentina.
      </p>
      <BuscadorSeries />
    </div>
  );
}
