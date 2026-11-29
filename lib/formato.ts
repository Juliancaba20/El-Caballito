export type Punto = { x: string; y: number; prov?: boolean };
export type Vista = {
  id: string;
  seccion: string;
  destacado?: boolean;
  titulo: string;
  frase: string;
  lectura: string;
  unidad: "%" | "$" | "usd" | "personas" | "millones";
  tipo: "lineas" | "barras";
  series?: { nombre: string; puntos: Punto[] }[];
  barras?: { nombre: string; valor: number }[];
  periodo?: string;
};

export function formato(v: number, u: Vista["unidad"]): string {
  const n = (d: number) => v.toLocaleString("es-AR", { maximumFractionDigits: d });
  switch (u) {
    case "%": return `${n(1)}%`;
    case "$": return `$${n(0)}`;
    case "usd": return `US$ ${n(0)} M`;
    case "millones": return `${n(1)} millones`;
    default: return n(0);
  }
}
