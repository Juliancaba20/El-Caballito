import type { MetadataRoute } from "next";
import { secciones, tablasDe } from "@/lib/catalog";
import { leerVistas } from "@/lib/vistas";

const sitio = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const con = new Set((await leerVistas()).filter((v) => !v.oculta).map((v) => v.seccion));
  const rutas = ["", "/explorador", "/metodologia", ...secciones.filter((s) => tablasDe(s.slug).length > 0 || con.has(s.slug)).map((s) => `/${s.slug}`)];
  return rutas.map((r) => ({ url: `${sitio}${r}`, changeFrequency: "daily" as const }));
}
