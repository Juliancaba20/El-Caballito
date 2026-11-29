import { readFile } from "node:fs/promises";
import path from "node:path";

export type Columna = { nombre: string; tipo: "numero" | "texto"; distintos: number | null };
export type Fila = Record<string, string | number | null>;
export type DatosTabla = {
  tabla: string;
  filas: number;
  columnas: Columna[];
  muestra: Fila[];
  completas: Fila[] | null;
};

export async function leerTabla(id: string): Promise<DatosTabla | null> {
  try {
    const txt = await readFile(path.join(process.cwd(), "data", "web", `${id}.json`), "utf8");
    return JSON.parse(txt) as DatosTabla;
  } catch {
    return null; // todavía no se descargaron los datos
  }
}

export async function actualizacion(): Promise<string | null> {
  try {
    const txt = await readFile(path.join(process.cwd(), "data", "manifest.json"), "utf8");
    return (JSON.parse(txt) as { actualizado: string }).actualizado;
  } catch {
    return null;
  }
}
