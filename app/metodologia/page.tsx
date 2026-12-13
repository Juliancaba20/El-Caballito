import type { Metadata } from "next";
import { FUENTES } from "@/lib/fuentes";

export const metadata: Metadata = { title: "Fuentes y signos convencionales" };

const signos: [string, string][] = [
  ["*", "Dato provisorio: puede cambiar cuando el INDEC lo revise."],
  ["**", "Dato preliminar."],
  ["e", "Dato estimado por extrapolación o proyección."],
  ["i", "Dato estimado por imputación."],
  ["u", "Dato de calidad inferior al estándar."],
  ["-", "Cero absoluto."],
  [".", "Dato no registrado."],
  ["...", "Dato no disponible a la fecha de presentación."],
  ["///", "Dato que no corresponde presentar."],
  ["s", "Dato confidencial por secreto estadístico."],
];

export default function Metodologia() {
  return (
    <div className="max-w-3xl pt-12">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Fuentes y signos convencionales</h1>
      <h2 className="mt-12 text-2xl font-medium">De dónde salen los datos</h2>
      <p className="mt-3 text-muted">
        Una vez por día (y, en días hábiles, dos veces más para el dólar y el Banco Central) el sitio guarda una copia actualizada de cada fuente. Los visitantes nunca consultan directamente a las APIs oficiales. Cada gráfico indica su fuente y la fecha del último dato publicado, y avisa cuando la fuente está atrasada. Este proyecto es independiente y no es oficial.
      </p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {FUENTES.map((f) => (
          <li key={f.nombre} className="py-4">
            <p className="font-medium">{f.nombre} <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-muted">{f.tipo}</span></p>
            <p className="mt-1 text-sm text-muted">{f.aporta}</p>
            <p className="mt-1 text-sm text-muted">{f.acceso}</p>
            <p className="mt-1 break-all font-mono text-xs text-muted">{f.direccion}</p>
          </li>
        ))}
      </ul>
      <h2 className="mt-12 text-2xl font-medium">Signos que aparecen en los datos</h2>
      <p className="mt-3 text-muted">El INDEC marca algunos valores con signos. Así se interpretan:</p>
      <dl className="mt-6 divide-y divide-line border-y border-line">
        {signos.map(([signo, texto]) => (
          <div key={signo} className="grid grid-cols-[4rem_1fr] gap-4 py-3">
            <dt className="font-mono text-sky-strong">{signo}</dt>
            <dd className="text-muted">{texto}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-muted">Los totales pueden no coincidir por redondeo de las cifras parciales.</p>
    </div>
  );
}
