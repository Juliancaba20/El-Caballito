import { buscar } from "@/lib/datosgob";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 120) ?? "";
  if (q.length < 2) return Response.json({ resultados: [] });
  try {
    return Response.json({ resultados: await buscar(q) }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return Response.json({ error: "No se pudo consultar el catálogo de datos.gob.ar en este momento." }, { status: 502 });
  }
}
