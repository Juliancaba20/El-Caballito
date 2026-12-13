import Link from "next/link";
import { secciones, tablasDe } from "@/lib/catalog";
import { leerVistas, formato } from "@/lib/vistas";

export default async function Inicio() {
  const vistas = await leerVistas();
  const clave = vistas.filter((v) => v.destacado && v.series && !v.oculta);
  const combinados = vistas.filter((v) => (v.combina?.length ?? 0) > 1 && !v.oculta).slice(0, 9);

  return (
    <>
      <section className="py-14 md:py-20">
        <h1 className="max-w-5xl text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
          La situación de la Argentina, en datos.
        </h1>
        <p className="mt-6 max-w-3xl text-lg text-muted">
          Inflación, pobreza, empleo, actividad económica, comercio exterior, dólar y más. Información oficial, actualizada todos los días, para que cualquier argentino pueda saber cómo está el país.
        </p>
      </section>

      {clave.length > 0 && (
        <section aria-labelledby="hoy" className="pb-14">
          <h2 id="hoy" className="text-xl font-semibold">Los últimos datos</h2>
          <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
            {clave.map((v) => {
              const s = v.series![0];
              const p = s.puntos[s.puntos.length - 1];
              return (
                <li key={v.id} className="border-t border-line pt-5">
                  <p className="text-sm text-muted">{v.titulo}</p>
                  <p className="mt-1 text-5xl font-semibold tracking-tight text-sky-strong">{formato(p.y, v.unidad)}</p>
                  <p className="mt-2 text-ink">{v.frase}</p>
                  <Link prefetch={false} href={`/${v.seccion}`} className="mt-2 inline-block text-sm text-sky-strong underline underline-offset-4">Ver el gráfico</Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {combinados.length > 0 && (
        <section aria-labelledby="combinados" className="pb-14">
          <h2 id="combinados" className="text-xl font-semibold">Gráficos que combinan varios organismos</h2>
          <p className="mt-1 max-w-3xl text-muted">Cada uno pone en un mismo gráfico datos de fuentes distintas. Además, en el <Link prefetch={false} href="/explorador" className="text-sky-strong underline underline-offset-4">comparador</Link> usted puede armar los suyos.</p>
          <ul className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
            {combinados.map((v) => (
              <li key={v.id} className="border-t border-line pt-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">{v.combina!.join(" + ")}</p>
                <Link prefetch={false} href={`/${v.seccion}`} className="mt-1 block text-lg font-medium hover:text-sky-strong">{v.titulo}</Link>
                <p className="mt-1 text-sm text-muted">{v.frase}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="temas">
        <h2 id="temas" className="text-xl font-semibold">Secciones</h2>
        <ul className="mt-4 grid gap-x-14 lg:grid-cols-2 3xl:grid-cols-3">
          {secciones.filter((s) => tablasDe(s.slug).length > 0 || vistas.some((v) => v.seccion === s.slug && !v.oculta)).map((s) => {
            const n = vistas.filter((v) => v.seccion === s.slug && !v.oculta).length;
            return (
              <li key={s.slug} className="border-t border-line">
                <Link prefetch={false} href={`/${s.slug}`} className="group block py-6">
                  <span className="text-2xl font-medium tracking-tight transition-colors group-hover:text-sky-strong">{s.titulo}</span>
                  <span className="mt-1 block text-muted">{s.resumen}</span>
                  {n > 0 && <span className="mt-1 block text-sm text-sky-strong">{n} {n === 1 ? "gráfico" : "gráficos"}</span>}
                </Link>
              </li>
            );
          })}
          <li className="border-t border-line">
            <Link prefetch={false} href="/explorador" className="group block py-6">
              <span className="text-2xl font-medium tracking-tight transition-colors group-hover:text-sky-strong">Comparador de series</span>
              <span className="mt-1 block text-muted">Combine en un mismo gráfico series del Banco Central, el INDEC, datos.gob.ar y más.</span>
            </Link>
          </li>
        </ul>
      </section>
    </>
  );
}
