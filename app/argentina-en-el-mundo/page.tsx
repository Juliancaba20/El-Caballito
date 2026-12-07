import type { Metadata } from "next";
import { PaginaSeccion } from "@/components/pagina-seccion";

export const metadata: Metadata = { title: "Argentina en el mundo" };

export default function Page() {
  return <PaginaSeccion slug="argentina-en-el-mundo" />;
}
