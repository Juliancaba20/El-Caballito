import Link from "next/link";
import { secciones, tablasDe } from "@/lib/catalog";
import { leerVistas, formato } from "@/lib/vistas";

export default async function Inicio() {
  const vistas = await leerVistas();
  const clave = vistas.filter((v) => v.destacado);

  return (
    <>
      <section className="py-16 md:py-20">
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
          Los datos del INDEC, explicados para que se entiendan.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted">
          Elija una pregunta y lea la respuesta en una frase, con un gráfico simple y una explicación de cómo leerlo.
        </p>
      </section>

      {clave.length > 0 && (
        <section aria-labelledby="hoy" className="pb-16">
          <h2 id="hoy" className="text-xl font-semibold">Lo último</h2>
          <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2">
            {clave.map((v) => {
              const s = v.series![0];
              const p = s.puntos[s.puntos.length - 1];
              return (
                <li key={v.id} className="border-t border-line pt-5">
                  <p className="text-sm text-muted">{v.titulo}</p>
                  <p className="mt-1 text-5xl font-semibold tracking-tight text-sky">{formato(p.y, v.unidad)}</p>
                  <p className="mt-2 text-ink">{v.frase}</p>
                  <Link href={`/${v.seccion}`} className="mt-2 inline-block text-sm text-sky underline underline-offset-4">Ver el gráfico y la explicación</Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="temas">
        <h2 id="temas" className="text-xl font-semibold">Todos los temas</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {secciones.map((s) => (
            <li key={s.slug}>
              <Link href={`/${s.slug}`} className="group grid gap-2 py-7 md:grid-cols-[1.2fr_1fr] md:gap-10">
                <span className="text-2xl font-medium tracking-tight transition-colors group-hover:text-sky md:text-3xl">{s.pregunta}</span>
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
