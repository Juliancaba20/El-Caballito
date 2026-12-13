import type { Frecuencia, Punto, Unidad, Vista } from "./formato";

export type SerieElegida = { clave: string; nombre: string; unidad: Unidad; unidadTexto?: string; frec: Frecuencia; fuente: string; puntos: Punto[] };
export type Resultado = { vista: Vista; baseCien: boolean; aviso?: string } | { error: string };

export const MAXIMO_SERIES = 4;
const norm = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

// ¿Se pueden dibujar los valores originales en un mismo eje? Solo si tienen la misma unidad (y una unidad concreta, no un número genérico).
export function mismaUnidad(s: SerieElegida[]): boolean {
  if (s.every((x) => x.unidadTexto)) return new Set(s.map((x) => norm(x.unidadTexto!))).size === 1;
  return s.every((x) => x.unidad === s[0].unidad && x.unidad !== "num");
}

const nombres = (n: string[]) => (n.length <= 2 ? n.join(" y ") : `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}`);

export function comparar(elegidas: SerieElegida[], opciones: { baseCien?: boolean } = {}): Resultado {
  if (elegidas.length === 0) return { error: "Elija al menos una serie." };
  const frecs = [...new Set(elegidas.map((s) => s.frec))];
  if (frecs.length > 1) return { error: `Las series elegidas se publican con frecuencias distintas (${frecs.join(" y ")}). Elija series con la misma frecuencia (por ejemplo, todas mensuales).` };

  const base = opciones.baseCien === true || !mismaUnidad(elegidas);
  // Eje común: el de la serie más larga; las demás se muestran donde se superponen con él.
  const maestro = [...elegidas].sort((a, b) => b.puntos.length - a.puntos.length)[0];
  let xs = maestro.puntos.map((p) => p.x);
  let series = elegidas.map((s) => ({ nombre: s.nombre, puntos: s.puntos.filter((p) => xs.includes(p.x)) }));

  if (base && elegidas.length > 1) { // período en que TODAS tienen datos
    const primero = Math.max(...series.map((s) => xs.indexOf(s.puntos[0]?.x ?? "")));
    xs = xs.slice(primero);
    const set = new Set(xs);
    series = series.map((s) => ({ ...s, puntos: s.puntos.filter((p) => set.has(p.x)) }));
  }
  if (elegidas.length > 1 && (xs.length < 2 || series.some((s) => s.puntos.length < 2))) return { error: "Estas series no tienen fechas en común: elija series que se superpongan en el tiempo." };
  if (series.some((s) => s.puntos.length < 2)) return { error: "La serie elegida tiene muy pocos datos." };

  if (base) {
    for (const s of series) {
      const y0 = s.puntos[0].y;
      if (!(y0 > 0)) return { error: `«${s.nombre}» empieza en cero o con un valor negativo y no se puede expresar como índice.` };
      s.puntos = s.puntos.map((p) => ({ x: p.x, y: Math.round((p.y / y0) * 10000) / 100 }));
    }
  }
  const unidad: Unidad = base ? "num" : elegidas[0].unidad;
  const fuentes = [...new Set(elegidas.map((s) => s.fuente).filter(Boolean))];
  const aviso = base && elegidas.length > 1 && !opciones.baseCien ? "Como las series tienen unidades distintas, se muestran como índice: el primer período en común vale 100." : undefined;
  const ultimo = xs[xs.length - 1];
  const vista: Vista = {
    id: "comparacion", seccion: "explorador", titulo: elegidas.length === 1 ? elegidas[0].nombre : "Comparación de series",
    grafico: `${nombres(elegidas.map((s) => s.nombre))}${base && elegidas.length > 1 ? " (índice, primer período en común = 100)" : ""}, en función del tiempo`,
    frase: `Último período: ${ultimo}.`, unidad, tipo: "lineas", frec: frecs[0], xs, series,
    fuente: fuentes.join(" · "), combina: elegidas.length > 1 ? fuentes : undefined,
  };
  return { vista, baseCien: base, aviso };
}
