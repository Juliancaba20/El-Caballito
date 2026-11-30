import type { Metadata } from "next";
import { PaginaSeccion } from "@/components/pagina-seccion";

export const metadata: Metadata = { title: "Comercio exterior" };

export default function Page() {
  return <PaginaSeccion slug="comercio-exterior" />;
}
