import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Vista } from "./formato";

export type { Vista } from "./formato";
export { formato } from "./formato";

export async function leerVistas(): Promise<Vista[]> {
  try {
    const txt = await readFile(path.join(process.cwd(), "data", "vistas.json"), "utf8");
    return (JSON.parse(txt) as { vistas: Vista[] }).vistas;
  } catch {
    return [];
  }
}
