import Link from "next/link";
import { notFound } from "next/navigation";
import { secciones, tablasDe } from "@/lib/catalog";
import { leerVistas } from "@/lib/vistas";
import { VistaDetalle } from "./vista-detalle";

export async function PaginaSeccion({ slug }: { slug: string }) {
  const s = secciones.find((x) => x.slug === slug);
  if (!s) notFound();
  const vistas = (await leerVistas()).filter((v) => v.seccion === slug && !v.oculta).sort((a, b) => Number(b.tipo === "mapa") - Number(a.tipo === "mapa")); // los mapas van primero
  const tablas = tablasDe(slug);

  return (
    <div className="pt-12">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{s.titulo}</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">{s.resumen}</p>

      {vistas.length > 0 ? (
        <div className="mt-8 grid gap-x-14 xl:grid-cols-2 3xl:grid-cols-3">
          {vistas.map((v) => <VistaDetalle key={v.id} v={v} />)}
        </div>
      ) : (
        <p className="mt-10 rounded-lg bg-sky-soft p-5">Todavía no hay datos cargados para esta sección. Ejecute <code className="font-mono">npm run datos</code>.</p>
      )}

      {tablas.length > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight">Tablas completas del INDEC</h2>
          <ul className="mt-4 grid gap-x-14 lg:grid-cols-2 3xl:grid-cols-3">
            {tablas.map((t) => (
              <li key={t.id} className="border-t border-line py-4">
                <Link prefetch={false} href={`/datos/${t.id}`} className="font-medium hover:text-sky-strong">{t.titulo}</Link>
                <p className="text-sm text-muted">{t.explicacion}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
