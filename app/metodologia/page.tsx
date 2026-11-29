import type { Metadata } from "next";

export const metadata: Metadata = { title: "Cómo leer los datos" };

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
    <div className="max-w-3xl py-14">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Cómo leer los datos</h1>
      <h2 className="mt-12 text-2xl font-medium">De dónde salen</h2>
      <p className="mt-3 text-muted">
        Todos los datos pertenecen al INDEC y se obtienen de su Catálogo API-INDEC, que está en etapa beta. El sitio guarda una copia que se actualiza una vez por día. Este proyecto es independiente y no es oficial.
      </p>
      <h2 className="mt-12 text-2xl font-medium">Signos que aparecen en los datos</h2>
      <p className="mt-3 text-muted">El INDEC marca algunos valores con signos. Así se interpretan:</p>
      <dl className="mt-6 divide-y divide-line border-y border-line">
        {signos.map(([signo, texto]) => (
          <div key={signo} className="grid grid-cols-[4rem_1fr] gap-4 py-3">
            <dt className="font-mono text-sky">{signo}</dt>
            <dd className="text-muted">{texto}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-muted">Los totales pueden no coincidir por redondeo de las cifras parciales.</p>
    </div>
  );
}
