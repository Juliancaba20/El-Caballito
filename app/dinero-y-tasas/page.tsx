import type { Metadata } from "next";
import { PaginaSeccion } from "@/components/pagina-seccion";

export const metadata: Metadata = { title: "Dinero y tasas" };

export default function Page() {
  return <PaginaSeccion slug="dinero-y-tasas" />;
}
