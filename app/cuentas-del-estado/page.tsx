import type { Metadata } from "next";
import { PaginaSeccion } from "@/components/pagina-seccion";

export const metadata: Metadata = { title: "Cuentas del Estado" };

export default function Page() {
  return <PaginaSeccion slug="cuentas-del-estado" />;
}
