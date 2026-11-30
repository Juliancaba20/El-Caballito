import { idValido, serie } from "@/lib/datosgob";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!idValido(id)) return Response.json({ error: "Identificador de serie no válido." }, { status: 400 });
  try {
    return Response.json(await serie(id), { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return Response.json({ error: "No se pudo obtener la serie en este momento." }, { status: 502 });
  }
}
