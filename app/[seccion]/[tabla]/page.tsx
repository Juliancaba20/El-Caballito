import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { tablas, secciones } from "@/lib/catalog";
import { leerTabla, actualizacion } from "@/lib/datos";
import { Explorador } from "@/components/explorador";

export function generateStaticParams() {
  return tablas.map((t) => ({ seccion: t.seccion, tabla: t.id }));
}

type Props = { params: Promise<{ seccion: string; tabla: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tabla } = await params;
  return { title: tablas.find((t) => t.id === tabla)?.titulo };
}

export default async function Tabla({ params }: Props) {
  const { seccion, tabla } = await params;
  const t = tablas.find((x) => x.id === tabla && x.seccion === seccion);
  const s = secciones.find((x) => x.slug === seccion);
  if (!t || !s) notFound();

  const datos = await leerTabla(t.id);
  const fecha = await actualizacion();
  const filas = datos?.completas ?? datos?.muestra ?? [];

  return (
    <div className="py-14">
      <Link href={`/${s.slug}`} className="text-sm text-muted hover:text-sky">Volver a {s.titulo}</Link>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">{t.titulo}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{t.explicacion}</p>
      <p className="mt-4 max-w-2xl rounded-lg bg-sky-soft p-4 text-sm text-ink">
        Esta es la tabla original del INDEC, con sus nombres técnicos. Para una explicación simple, mire los gráficos de <Link href={`/${s.slug}`} className="underline underline-offset-4">{s.titulo}</Link>.
      </p>

      {!datos ? (
        <p className="mt-10 rounded-lg bg-sky-soft p-5 text-ink">
          Todavía no hay datos cargados para esta tabla. Ejecute <code className="font-mono">npm run datos</code> para descargarlos.
        </p>
      ) : (
        <>
          <p className="mt-4 text-sm text-muted">
            {datos.filas.toLocaleString("es-AR")} registros en total
            {datos.completas ? "" : " · se muestra una vista previa de los primeros 200"}
            {fecha ? ` · actualizado el ${new Date(fecha).toLocaleDateString("es-AR")}` : ""}
          </p>
          <Explorador columnas={datos.columnas} filas={filas} />
        </>
      )}
    </div>
  );
}
