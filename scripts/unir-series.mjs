// Agrega/actualiza las vistas de datos.gob.ar y las derivadas en data/vistas.json SIN recalcular las del INDEC
// (no necesita data/raw). Se usa en "npm run series".
import { readFileSync, writeFileSync } from "node:fs";
import { IDS_DERIVADAS, configSeries, vistasDeSeries } from "./lib-series.mjs";
import { vistasDerivadas, vistasDeMundo, configMundo } from "./lib-series.mjs";

const base = JSON.parse(readFileSync("data/vistas.json", "utf8")).vistas;
const propias = new Set(configSeries().flatMap((c) => [c.clave, `${c.clave}_diario`, `${c.clave}_variacion_diaria`]));
for (const id of IDS_DERIVADAS) propias.add(id);
for (const m of configMundo()) propias.add(m.clave);
const indec = base.filter((v) => !propias.has(v.id));
const series = vistasDeSeries();
const derivadas = vistasDerivadas([...indec, ...series]);
const mundo = vistasDeMundo();
writeFileSync("data/vistas.json", JSON.stringify({ vistas: [...indec, ...series, ...derivadas, ...mundo] }));
console.log(`✔ ${series.length} vistas de datos.gob.ar y ${derivadas.length} combinadas y ${mundo.length} internacionales incorporadas (${indec.length} del INDEC conservadas)`);
