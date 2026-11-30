import type { Metadata } from "next";
import { PaginaSeccion } from "@/components/pagina-seccion";

export const metadata: Metadata = { title: "Actividad económica" };

export default function Page() {
  return <PaginaSeccion slug="actividad-economica" />;
}
