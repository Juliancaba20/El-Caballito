import type { Metadata } from "next";
import { PaginaSeccion } from "@/components/pagina-seccion";

export const metadata: Metadata = { title: "Trabajo y pobreza" };

export default function Page() {
  return <PaginaSeccion slug="trabajo-y-pobreza" />;
}
