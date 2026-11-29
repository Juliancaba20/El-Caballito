import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { secciones, tablasDe } from "@/lib/catalog";
import { leerVistas } from "@/lib/vistas";
import { VistaDetalle } from "@/components/vista-detalle";

export function generateStaticParams() {
  return secciones.map((s) => ({ seccion: s.slug }));
}

type Props = { params: Promise<{ seccion: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seccion } = await params;
  const s = secciones.find((x) => x.slug === seccion);
  return { title: s?.titulo };
}

export default async function Seccion({ params }: Props) {
  const { seccion } = await params;
  const s = secciones.find((x) => x.slug === seccion);
  if (!s) notFound();
  const vistas = (await leerVistas()).filter((v) => v.seccion === s.slug);

  return (
    <div className="py-14">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{s.pregunta}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{s.resumen}</p>

      <div className="mt-6 divide-y divide-line border-t border-line">
        {vistas.map((v) => <VistaDetalle key={v.id} v={v} />)}
      </div>

      <h2 className="mt-14 text-2xl font-semibold tracking-tight">Datos completos</h2>
      <p className="mt-2 max-w-2xl text-muted">Las tablas originales del INDEC, para quien quiera mirar el detalle. Son más técnicas.</p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {tablasDe(s.slug).map((t) => (
          <li key={t.id} className="grid gap-2 py-6 md:grid-cols-[1fr_1.4fr] md:gap-10">
            <h2 className="text-xl font-medium">
              <Link href={`/${s.slug}/${t.id}`} className="hover:text-sky">{t.titulo}</Link>
            </h2>
            <p className="text-muted">{t.explicacion}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
