import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { secciones, tablasDe } from "@/lib/catalog";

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

  return (
    <div className="py-14">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{s.pregunta}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{s.resumen}</p>

      <ul className="mt-12 divide-y divide-line border-y border-line">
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
