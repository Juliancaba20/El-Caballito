// Comparaciones internacionales: Banco Mundial (historia) y FMI (proyecciones). APIs públicas sin clave.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dormir, pedirJSON } from "./lib-http.mjs";

const WB = process.env.WORLDBANK_BASE ?? "https://api.worldbank.org/v2";
const IMF = process.env.IMF_BASE ?? "https://www.imf.org/external/datamapper/api/v1";

try {
  const config = JSON.parse(await readFile("config/mundo.json", "utf8"));
  await mkdir("data/mundo", { recursive: true });
  for (const c of config) {
    const salida = { clave: c.clave, wb: {}, imf: {} };
    try {
      if (c.wb) {
        const j = await pedirJSON(`${WB}/country/${c.paises.join(";")}/indicator/${c.wb}?${new URLSearchParams({ format: "json", per_page: "3000", date: `${c.desde ?? 1990}:${new Date().getFullYear()}` })}`);
        for (const r of Array.isArray(j) ? j[1] ?? [] : []) {
          if (typeof r.value !== "number") continue;
          (salida.wb[r.countryiso3code] ??= []).push({ a: Number(r.date), y: Math.round(r.value * 100) / 100 });
        }
        for (const k of Object.keys(salida.wb)) salida.wb[k].sort((x, y) => x.a - y.a);
      }
      if (c.imf) {
        for (const p of c.imfPaises ?? c.paises) {
          const j = await pedirJSON(`${IMF}/${c.imf}/${p}`);
          const v = j.values?.[c.imf]?.[p] ?? {};
          salida.imf[p] = Object.entries(v).filter(([, y]) => typeof y === "number").map(([a, y]) => ({ a: Number(a), y: Math.round(y * 100) / 100 })).sort((x, y) => x.a - y.a);
          await dormir(250);
        }
      }
      const n = Object.values(salida.wb).concat(Object.values(salida.imf)).reduce((s, x) => s + x.length, 0);
      if (!n) throw new Error("sin datos");
      await writeFile(`data/mundo/${c.clave}.json`, JSON.stringify(salida));
      console.log(`✔ ${c.clave}: Banco Mundial ${Object.keys(salida.wb).length} países, FMI ${Object.keys(salida.imf).length} países`);
    } catch (e) { console.log(`⚠ ${c.clave}: ${e.message}`); }
    await dormir(250);
  }
} catch (e) {
  console.log(`⚠ No se pudieron actualizar las comparaciones internacionales: ${e.message}`);
}
