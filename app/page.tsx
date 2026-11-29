import Link from "next/link";
import { secciones, tablasDe } from "@/lib/catalog";

export default function Inicio() {
  return (
    <>
      <section className="py-16 md:py-24">
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
          Los datos del INDEC, explicados para que se entiendan.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted">
          Precios, economía, trabajo, población y comercio exterior. Elija una pregunta y vea la respuesta con gráficos claros y palabras simples.
        </p>
      </section>

      <section aria-labelledby="preguntas">
        <h2 id="preguntas" className="sr-only">Temas</h2>
        <ul className="divide-y divide-line border-y border-line">
          {secciones.map((s) => (
            <li key={s.slug}>
              <Link href={`/${s.slug}`} className="group grid gap-2 py-7 md:grid-cols-[1.2fr_1fr] md:gap-10">
                <span className="text-2xl font-medium tracking-tight transition-colors group-hover:text-sky md:text-3xl">
                  {s.pregunta}
                </span>
                <span className="text-muted">
                  {s.resumen}
                  <span className="mt-1 block text-sm text-sky">{tablasDe(s.slug).length} series de datos</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
