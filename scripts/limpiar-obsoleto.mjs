// Borra carpetas de versiones anteriores que ya no se usan y rompen la compilación.
import { existsSync, rmSync } from "node:fs";

const OBSOLETAS = ["app/[seccion]", "app/catalogo"];
let borradas = 0;
for (const ruta of OBSOLETAS) {
  if (existsSync(ruta)) { rmSync(ruta, { recursive: true, force: true }); console.log(`Borrada: ${ruta}`); borradas++; }
}
console.log(borradas ? `Listo: ${borradas} carpeta(s) obsoleta(s) eliminada(s).` : "No había nada para limpiar.");
