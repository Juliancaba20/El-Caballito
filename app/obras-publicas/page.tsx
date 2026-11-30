import type { Metadata } from "next";
import { PaginaSeccion } from "@/components/pagina-seccion";

export const metadata: Metadata = { title: "Obras públicas" };

export default function Page() {
  return <PaginaSeccion slug="obras-publicas" />;
}
