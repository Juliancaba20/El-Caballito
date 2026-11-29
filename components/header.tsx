import Link from "next/link";
import { secciones } from "@/lib/catalog";
import { ThemeToggle } from "./theme-toggle";

export function Header() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
        <Link href="/" className="text-xl font-semibold tracking-tight text-ink">
          El <span className="text-sky">Caballito</span>
        </Link>
        <nav aria-label="Principal" className="order-3 flex w-full flex-wrap gap-x-5 gap-y-1 text-sm text-muted md:order-none md:w-auto">
          {secciones.map((s) => (
            <Link key={s.slug} href={`/${s.slug}`} className="hover:text-sky">
              {s.titulo}
            </Link>
          ))}
          <Link href="/catalogo" className="hover:text-sky">Catálogo</Link>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
