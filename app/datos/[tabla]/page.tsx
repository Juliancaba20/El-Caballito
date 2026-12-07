import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { tablas, secciones } from "@/lib/catalog";
import { leerTabla, actualizacion } from "@/lib/datos";
import { Explorador } from "@/components/explorador";

export function generateStaticParams() {
  return tablas.map((t) => ({ tabla: t.id }));
}

type Props = { params: Promise<{ tabla: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tabla } = await params;
  return { title: tablas.find((t) => t.id === tabla)?.titulo };
}

export default async function Tabla({ params }: Props) {
  const { tabla } = await params;
  const t = tablas.find((x) => x.id === tabla);
  const s = secciones.find((x) => x.slug === t?.seccion);
  if (!t || !s) notFound();

  const datos = await leerTabla(t.id);
  const fecha = await actualizacion();
  const todasLasFilas = datos?.completas ?? datos?.muestra ?? [];
  const filas = todasLasFilas.slice(0, 5000); // tope para que la página cargue rápido

  return (
    <div className="pt-12">
      <Link href={`/${s.slug}`} className="text-sm text-muted hover:text-sky-strong">Volver a {s.titulo}</Link>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">{t.titulo}</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">{t.explicacion}</p>
      <p className="mt-2 text-sm text-muted">Tabla original del INDEC, con sus nombres técnicos.</p>

      {!datos ? (
        <p className="mt-10 rounded-lg bg-sky-soft p-5">Todavía no hay datos cargados para esta tabla. Ejecute <code className="font-mono">npm run datos</code>.</p>
      ) : (
        <>
          <p className="mt-4 text-sm text-muted">
            {datos.filas.toLocaleString("es-AR")} registros en total
            {datos.completas ? (todasLasFilas.length > 5000 ? " · se usan las primeras 5.000 filas para el gráfico" : "") : " · se muestra una vista previa de los primeros 200"}
            {fecha ? ` · actualizado el ${new Date(fecha).toLocaleDateString("es-AR")}` : ""}
          </p>
          <Explorador columnas={datos.columnas} filas={filas} />
        </>
      )}
    </div>
  );
}
