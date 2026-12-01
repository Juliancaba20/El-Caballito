// Agrega/actualiza las vistas de datos.gob.ar en data/vistas.json SIN recalcular las del INDEC
// (no necesita data/raw). Se usa en "npm run series".
import { readFileSync, writeFileSync } from "node:fs";
import { configSeries, vistasDeSeries } from "./lib-series.mjs";

const base = JSON.parse(readFileSync("data/vistas.json", "utf8")).vistas;
const propias = new Set(configSeries().map((c) => c.clave));
const nuevas = vistasDeSeries();
writeFileSync("data/vistas.json", JSON.stringify({ vistas: [...base.filter((v) => !propias.has(v.id)), ...nuevas] }));
console.log(`✔ ${nuevas.length} vistas de datos.gob.ar incorporadas (${base.filter((v) => !propias.has(v.id)).length} del INDEC conservadas)`);
