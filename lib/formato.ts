export type Punto = { x: string; y: number; prov?: boolean };
export type Frecuencia = "dia" | "mes" | "trimestre" | "semestre" | "año";
export type Unidad = "%" | "$" | "usd" | "usd1" | "pesosM" | "personas" | "millones" | "num";
export type Vista = {
  id: string;
  seccion: string;
  destacado?: boolean;
  titulo: string;
  grafico: string; // qué es el gráfico, ej. "Inflación mensual en función del tiempo"
  frase: string; // el dato concreto más reciente
  fuente?: string;
  ultimoDato?: string; // fecha ISO del último dato publicado por la fuente
  combina?: string[]; // organismos cuyos datos se combinan en el gráfico
  oculta?: boolean; // se usa para armar otros gráficos pero no se muestra sola
  xs?: string[]; // etiquetas del eje horizontal cuando las series no comparten todas las fechas
  unidad: Unidad;
  tipo: "lineas" | "barras" | "mapa";
  nivel?: "provincias" | "departamentos";
  indicadores?: { id: string; titulo: string; unidad: Unidad; valores: Record<string, number> }[];
  frec?: Frecuencia;
  series?: { nombre: string; puntos: Punto[] }[];
  barras?: { nombre: string; valor: number }[];
  periodo?: string;
};

export function formato(v: number, u: Unidad): string {
  const n = (d: number) => v.toLocaleString("es-AR", { maximumFractionDigits: d });
  switch (u) {
    case "%": return `${n(1)}%`;
    case "$": return `$${n(v !== 0 && Math.abs(v) < 100 ? 2 : 0)}`;
    case "usd": return `US$ ${n(0)} M`;
    case "usd1": return `US$ ${n(0)}`;
    case "pesosM": return Math.abs(v) >= 1e6 ? `$${(v / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} billones` : `$${n(0)} M`;
    case "millones": return `${n(1)} millones`;
    case "personas": return n(0);
    default: return n(Math.abs(v) < 100 ? 2 : 0);
  }
}
