import Image from "next/image";
import Link from "next/link";
import { secciones, tablasDe } from "@/lib/catalog";
import { leerVistas } from "@/lib/vistas";
import { ThemeToggle } from "./theme-toggle";

export const CONTENEDOR = "mx-auto w-full max-w-[2400px] px-4 sm:px-8 lg:px-12 2xl:px-16";

export async function Header() {
  const con = new Set((await leerVistas()).filter((v) => !v.oculta).map((v) => v.seccion));
  const visibles = secciones.filter((s) => tablasDe(s.slug).length > 0 || con.has(s.slug));
  return (
    <header className="border-b border-line">
      <div className={`${CONTENEDOR} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3 xl:grid xl:grid-cols-[auto_1fr_auto]`}>
        <Link prefetch={false} href="/" className="flex items-center gap-3 justify-self-start whitespace-nowrap text-xl font-semibold tracking-tight text-ink">
          <Image src="/logo.png" alt="" width={36} height={41} priority className="h-10 w-auto" />
          <span>El <span className="text-sky-strong">Caballito</span></span>
        </Link>
        <nav aria-label="Principal" className="order-3 flex w-full flex-wrap justify-center gap-x-3.5 gap-y-1 text-[13px] text-muted xl:order-none xl:w-auto xl:px-2 2xl:gap-x-5 2xl:text-sm">
          {visibles.map((s) => (
            <Link prefetch={false} key={s.slug} href={`/${s.slug}`} className="whitespace-nowrap hover:text-sky-strong">{s.titulo}</Link>
          ))}
          <Link prefetch={false} href="/explorador" className="whitespace-nowrap font-medium text-ink hover:text-sky-strong">Comparador</Link>
        </nav>
        <div className="justify-self-end whitespace-nowrap"><ThemeToggle /></div>
      </div>
    </header>
  );
}
