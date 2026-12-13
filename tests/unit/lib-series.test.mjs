import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const original = process.cwd();
const esc = (o) => JSON.stringify(o);
let lib;

const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const mensual = (n, f) => Array.from({ length: n }, (_, i) => ({ x: `${meses[i % 12]} ${2024 + Math.floor(i / 12)}`, y: f(i) }));
const diario = (n, f) => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(2026, 9, 1) + i * 86400000).toISOString().slice(0, 10); return { x: d, f: d, y: f(i) }; });

beforeAll(async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "caballito-"));
  mkdirSync(path.join(dir, "config")); mkdirSync(path.join(dir, "data/series"), { recursive: true }); mkdirSync(path.join(dir, "data/mundo"), { recursive: true });
  writeFileSync(path.join(dir, "config/series.json"), esc([
    { clave: "dolar_oficial", seccion: "dolar-y-reservas", unidad: "$", titulo: "Dólar oficial", grafico: "Dólar ({u})", frase: "En {x}, cerró a {v}.", diario: true, variacion: "porcentual", nombreDiario: { sujeto: "el dólar oficial", sube: "subió", baja: "bajó" }, destacado: true },
    { clave: "base_monetaria", seccion: "dinero-y-tasas", unidad: "pesosM", unidadAuto: true, titulo: "Base", grafico: "Base", frase: "En {x}, era de {v}." },
    { clave: "banda_superior", seccion: "dolar-y-reservas", unidad: "$", titulo: "Techo", grafico: "Techo", frase: "Techo {v}", soloDerivada: true },
  ]));
  writeFileSync(path.join(dir, "config/mundo.json"), esc([{ clave: "mundo_inflacion", titulo: "Inflación", unidad: "%", desde: 1990, paises: ["ARG", "BRA"], wb: "X", imf: "Y", imfPaises: ["ARG"], grafico: "g", frase: "En {a}: {ARG} y {BRA}." }]));
  writeFileSync(path.join(dir, "data/series/dolar_oficial.json"), esc({ clave: "dolar_oficial", origen: "bcra", fuenteTexto: "BCRA", frec: "mes", frecOriginal: "dia", ultima: "2026-10-30", unidadApi: "$ por USD", puntos: mensual(30, (i) => 100 + i * 10) }));
  writeFileSync(path.join(dir, "data/series/dolar_oficial_diario.json"), esc({ clave: "dolar_oficial", frec: "dia", puntos: diario(60, (i) => 1000 + i * 10) }));
  writeFileSync(path.join(dir, "data/series/base_monetaria.json"), esc({ clave: "base_monetaria", origen: "datosgob", fuente: "MECON", frec: "mes", ultima: "2026-09-01", unidadApi: "Miles de pesos", puntos: mensual(20, () => 41_000_000_000) }));
  // la banda se publica solo cuando cambia (dos valores en 60 días)
  writeFileSync(path.join(dir, "data/series/banda_superior_diario.json"), esc({ clave: "banda_superior", frec: "dia", puntos: [diario(1, () => 1600)[0], { ...diario(31, () => 1700)[30] }] }));
  writeFileSync(path.join(dir, "data/series/banda_inferior_diario.json"), esc({ clave: "banda_inferior", frec: "dia", puntos: [diario(1, () => 900)[0]] }));
  writeFileSync(path.join(dir, "data/series/banda_superior.json"), esc({ clave: "banda_superior", origen: "bcra", fuenteTexto: "BCRA", frec: "mes", ultima: "2026-10-30", puntos: mensual(5, (i) => 1500 + i) }));
  const cfg = JSON.parse(readFileSync(path.join(dir, "config/series.json"), "utf8"));
  for (const [clave, base] of [["dolar_blue", 1100], ["dolar_mep", 1050]]) {
    cfg.push({ clave, seccion: "dolar-y-reservas", unidad: "$", titulo: clave, grafico: clave, frase: "x {v}", diario: true, variacion: "porcentual" });
    writeFileSync(path.join(dir, `data/series/${clave}.json`), esc({ clave, origen: "mercado", fuenteTexto: "ArgentinaDatos.com (API pública no oficial; datos de mercado)", frec: "mes", frecOriginal: "dia", ultima: "2026-11-29", puntos: mensual(30, (i) => base + i * 10) }));
    writeFileSync(path.join(dir, `data/series/${clave}_diario.json`), esc({ clave, frec: "dia", puntos: diario(60, (i) => base + i * 3) }));
  }
  writeFileSync(path.join(dir, "config/series.json"), esc(cfg));
  writeFileSync(path.join(dir, "data/mundo/mundo_inflacion.json"), esc({ clave: "mundo_inflacion",
    wb: { ARG: [{ a: 2022, y: 72 }, { a: 2023, y: 133 }, { a: 2024, y: 220 }], BRA: [{ a: 2022, y: 9 }, { a: 2023, y: 4.6 }, { a: 2024, y: 4.4 }] },
    imf: { ARG: [{ a: 2024, y: 219 }, { a: 2025, y: 40 }, { a: 2026, y: 22 }, { a: 2040, y: 5 }] } }));
  process.chdir(dir);
  lib = await import("../../scripts/lib-series.mjs");
});
afterAll(() => process.chdir(original));

describe("vistas de series", () => {
  it("convierte miles de pesos a millones según la unidad de la API", () => {
    const v = lib.vistasDeSeries().find((x) => x.id === "base_monetaria");
    expect(v.unidad).toBe("pesosM");
    expect(v.series[0].puntos[0].y).toBe(41_000_000); // 41.000.000.000 miles = 41.000.000 millones
    expect(v.frase).toContain("billones");
  });
  it("usa la fuente que declara el archivo y guarda la fecha del último dato", () => {
    const vs = lib.vistasDeSeries();
    expect(vs.find((x) => x.id === "dolar_oficial").fuente).toBe("BCRA");
    expect(vs.find((x) => x.id === "dolar_oficial").ultimoDato).toBe("2026-10-30");
    expect(vs.find((x) => x.id === "base_monetaria").fuente).toContain("Datos Argentina");
  });
  it("arma la vista día a día con la variación contra el día anterior y a 30 días", () => {
    const d = lib.vistasDeSeries().find((x) => x.id === "dolar_oficial_diario");
    expect(d.frec).toBe("dia");
    expect(d.frase).toMatch(/subió 0,63% respecto del día anterior/);
    expect(d.frase).toMatch(/en los últimos 30 días/);
    expect(d.ultimoDato).toBe("2026-11-29");
  });
  it("calcula la variación diaria", () => {
    const v = lib.vistasDeSeries().find((x) => x.id === "dolar_oficial_variacion_diaria");
    expect(v.unidad).toBe("%");
    expect(v.series[0].puntos).toHaveLength(59);
  });
  it("los destacados del inicio son los gráficos día a día, no los mensuales", () => {
    const vs = lib.vistasDeSeries();
    expect(vs.find((x) => x.id === "dolar_oficial").destacado).toBe(false);
    expect(vs.find((x) => x.id === "dolar_oficial_diario").destacado).toBe(true);
  });
  it("las series «solo derivadas» quedan ocultas", () => {
    expect(lib.vistasDeSeries().filter((x) => x.id.startsWith("banda_superior")).every((x) => x.oculta)).toBe(true);
  });
});

describe("gráficos combinados", () => {
  const base = [
    { id: "ipc_anual", series: [{ puntos: mensual(30, () => 30) }] }, { id: "ipc_mensual", series: [{ puntos: mensual(30, () => 2) }] },
  ];
  it("compara el dólar con la inflación y aclara cuál subió más", () => {
    const v = lib.vistasDerivadas([...base, ...lib.vistasDeSeries()]).find((x) => x.id === "dolar_vs_inflacion");
    expect(v).toBeTruthy();
    expect(v.series).toHaveLength(2);
    expect(v.frase).toMatch(/el dólar subió (menos|más) que los precios/);
  });
  it("no inventa gráficos si falta una de las fuentes", () => {
    expect(lib.vistasDerivadas([]).length).toBe(0);
  });
});

describe("dólar y bandas", () => {
  it("usa el último valor vigente de cada límite aunque no cambie todos los días", () => {
    const v = lib.vistasDerivadas(lib.vistasDeSeries()).find((x) => x.id === "dolar_y_bandas");
    expect(v).toBeTruthy();
    expect(v.series.map((x) => x.nombre)).toEqual(["Dólar oficial", "Techo de la banda", "Piso de la banda"]);
    const techo = v.series[1].puntos;
    expect(techo[0].y).toBe(1600);          // antes del cambio rige el valor anterior
    expect(techo[techo.length - 1].y).toBe(1700); // después del cambio rige el nuevo
    expect(new Set(v.series.map((x) => x.puntos.length)).size).toBe(1); // las tres líneas comparten fechas
    expect(v.frase).toMatch(/le faltaba .*% para llegar al techo/);
  });
});

describe("todos los dólares en un mismo gráfico", () => {
  it("junta el oficial (BCRA) con los paralelos (no oficiales) y lo declara", () => {
    const todas = lib.vistasDeSeries();
    const mensualV = lib.vistasDerivadas(todas).find((x) => x.id === "dolares_juntos");
    expect(mensualV.series.map((x) => x.nombre)).toEqual(["Oficial (BCRA)", "MEP", "Blue"]);
    expect(mensualV.combina).toEqual(["BCRA", "ArgentinaDatos.com"]);
    expect(mensualV.fuente).toMatch(/no oficial/);
    expect(mensualV.xs.length).toBeGreaterThan(20);
  });
  it("la versión día a día usa el eje de fechas de todas las series", () => {
    const v = lib.vistasDerivadas(lib.vistasDeSeries()).find((x) => x.id === "dolares_juntos_diario");
    expect(v.frec).toBe("dia");
    expect(v.series).toHaveLength(3);
    for (const s of v.series) for (const p of s.puntos) expect(v.xs).toContain(p.x);
    expect(v.frase).toMatch(/Último dato de cada uno/);
  });
});

describe("comparaciones internacionales", () => {
  it("une la proyección del FMI al último dato histórico y nunca habla de un año futuro como real", () => {
    const [v] = lib.vistasDeMundo();
    const proy = v.series.find((s) => s.nombre.includes("proyección"));
    expect(proy.puntos[0]).toEqual({ x: "2024", y: 220 });
    expect(proy.puntos.map((p) => p.x)).toEqual(["2024", "2025", "2026"]); // 2040 queda fuera: demasiado lejano
    expect(v.frase).toBe("En 2024: 220% y 4,4%.");
    expect(v.xs).toEqual([...v.xs].sort());
  });
});
