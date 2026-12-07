import Link from "next/link";
import { CONTENEDOR } from "./header";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className={`${CONTENEDOR} flex min-h-24 flex-col justify-center gap-1 py-6 text-sm text-muted`}>
        <p>Datos oficiales: INDEC y Datos Argentina (datos.gob.ar). Sitio independiente, no oficial.</p>
        <p>
          <Link prefetch={false} href="/metodologia" className="underline underline-offset-4 hover:text-sky-strong">Fuentes y signos que usa el INDEC</Link>
        </p>
      </div>
    </footer>
  );
}
