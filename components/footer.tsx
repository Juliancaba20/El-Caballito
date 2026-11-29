import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted">
        <p>
          Fuente: INDEC, Catálogo API-INDEC. Este sitio es un proyecto independiente y no es oficial del INDEC.
        </p>
        <p className="mt-2">
          <Link href="/metodologia" className="underline underline-offset-4 hover:text-sky">
            Cómo leer los datos y de dónde salen
          </Link>
        </p>
      </div>
    </footer>
  );
}
