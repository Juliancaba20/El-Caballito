import datos from "../../../../data/vistas.json";
import type { Vista } from "@/lib/formato";

// Las series que el sitio ya tiene guardadas (BCRA, INDEC, datos.gob.ar, etc.), para poder compararlas entre sí.
const vistas = (datos as unknown as { vistas: Vista[] }).vistas;

function aplanar() {
  const out: { clave: string; nombre: string; unidad: string; frec: string; fuente: string; puntos: { x: string; y: number }[] }[] = [];
  for (const v of vistas) {
    if (v.tipo !== "lineas" || v.oculta || !v.series) continue;
    v.series.forEach((s, k) => {
      if (s.puntos.length < 12 || /proyecci/i.test(s.nombre)) return;
      out.push({ clave: `${v.id}#${k}`, nombre: v.series!.length === 1 ? v.titulo : `${v.titulo}: ${s.nombre}`, unidad: v.unidad, frec: v.frec ?? "mes", fuente: v.fuente ?? "", puntos: s.puntos.map((p) => ({ x: p.x, y: p.y })) });
    });
  }
  return out;
}

export async function GET(req: Request) {
  const clave = new URL(req.url).searchParams.get("clave");
  const todas = aplanar();
  const cabecera = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
  if (!clave) return Response.json({ series: todas.map(({ puntos, ...resto }) => { void puntos; return resto; }) }, { headers: cabecera });
  const s = todas.find((x) => x.clave === clave);
  return s ? Response.json(s, { headers: cabecera }) : Response.json({ error: "Serie no encontrada." }, { status: 404 });
}
