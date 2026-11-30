import type { Frecuencia } from "./formato";

const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// "2026-03-01" -> etiqueta legible según la frecuencia de la serie
export function etiqueta(fecha: string, frec: Frecuencia): string {
  const [a, m, d] = fecha.slice(0, 10).split("-").map(Number);
  if (!a) return fecha;
  switch (frec) {
    case "año": return String(a);
    case "semestre": return `${m <= 6 ? 1 : 2}.º sem. ${a}`;
    case "trimestre": return `${Math.floor((m - 1) / 3) + 1}.º trim. ${a}`;
    case "dia": return `${d} ${MES[m - 1]} ${a}`;
    default: return `${MES[m - 1]} ${a}`;
  }
}

// La API indica la frecuencia como "month", "R/P1M", etc.
export function frecuenciaDe(texto: string | undefined): Frecuencia {
  const t = texto ?? "";
  if (/day|P1D/i.test(t)) return "dia";
  if (/quarter|P3M/i.test(t)) return "trimestre";
  if (/semester|P6M/i.test(t)) return "semestre";
  if (/year|P1Y/i.test(t)) return "año";
  return "mes";
}
