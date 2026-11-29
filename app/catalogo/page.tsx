import type { Metadata } from "next";
import { secciones, tablasDe } from "@/lib/catalog";

export const metadata: Metadata = { title: "Catálogo de datos" };

export default function Catalogo() {
  return (
    <div className="py-14">
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Catálogo de datos</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Las 19 tablas públicas del INDEC que usa este sitio, agrupadas por tema.
      </p>
      {secciones.map((s) => (
        <section key={s.slug} className="mt-12">
          <h2 className="text-2xl font-medium">{s.titulo}</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {tablasDe(s.slug).map((t) => (
              <li key={t.id} className="grid gap-1 py-4 md:grid-cols-[1fr_1.4fr] md:gap-10">
                <span className="font-medium">{t.titulo}</span>
                <span className="text-muted">
                  {t.explicacion}
                  <code className="mt-1 block font-mono text-xs">{t.id}</code>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
