import { describe, expect, it } from "vitest";
import { comparar, mismaUnidad, type SerieElegida } from "@/lib/comparar";

const meses = ["ene", "feb", "mar", "abr", "may", "jun"];
const pts = (desde: number, n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => ({ x: `${meses[(desde + i) % 6]} ${2025 + Math.floor((desde + i) / 6)}`, y: f(i) }));
const serie = (o: Partial<SerieElegida> & { clave: string }): SerieElegida => ({ nombre: o.clave, unidad: "$", frec: "mes", fuente: "BCRA", puntos: pts(0, 6, (i) => 100 + i), ...o });

describe("comparar series", () => {
  it("con la misma unidad concreta dibuja los valores originales", () => {
    const r = comparar([serie({ clave: "a" }), serie({ clave: "b", puntos: pts(0, 6, (i) => 200 + i) })]);
    expect("vista" in r && r.baseCien).toBe(false);
    expect("vista" in r && r.vista.series![1].puntos[0].y).toBe(200);
  });
  it("con unidades distintas pasa solo a índice (primer período en común = 100) y lo avisa", () => {
    const r = comparar([serie({ clave: "a", unidad: "$" }), serie({ clave: "b", unidad: "%", puntos: pts(0, 6, (i) => 5 + i) })]);
    if (!("vista" in r)) throw new Error(r.error);
    expect(r.baseCien).toBe(true);
    expect(r.aviso).toMatch(/unidades distintas/);
    expect(r.vista.series!.map((s) => s.puntos[0].y)).toEqual([100, 100]);
    expect(r.vista.series![0].puntos[5].y).toBeCloseTo(105, 5);
  });
  it("un número genérico («num») no se compara en valores crudos con otro", () => {
    expect(mismaUnidad([serie({ clave: "a", unidad: "num" }), serie({ clave: "b", unidad: "num" })])).toBe(false);
    expect(mismaUnidad([serie({ clave: "a", unidad: "num", unidadTexto: "Toneladas" }), serie({ clave: "b", unidad: "num", unidadTexto: "toneladas " })])).toBe(true);
  });
  it("rechaza series de frecuencias distintas con un mensaje claro", () => {
    const r = comparar([serie({ clave: "a" }), serie({ clave: "b", frec: "trimestre" })]);
    expect("error" in r && r.error).toMatch(/frecuencias distintas/);
  });
  it("el índice usa solo el período en que todas tienen datos", () => {
    const r = comparar([serie({ clave: "larga", puntos: pts(0, 6, (i) => 10 + i) }), serie({ clave: "corta", unidad: "%", puntos: pts(3, 3, (i) => 50 + i) })]);
    if (!("vista" in r)) throw new Error(r.error);
    expect(r.vista.xs).toEqual(["abr 2025", "may 2025", "jun 2025"]);
    expect(r.vista.series![0].puntos[0].y).toBe(100); // 13 -> 100
  });
  it("avisa si no hay fechas en común", () => {
    const r = comparar([serie({ clave: "a", puntos: pts(0, 3, () => 1) }), serie({ clave: "b", unidad: "%", puntos: pts(3, 3, () => 2) })]);
    expect("error" in r && r.error).toMatch(/fechas en común/);
  });
  it("no convierte a índice una serie que empieza en cero", () => {
    const r = comparar([serie({ clave: "a" }), serie({ clave: "b", unidad: "%", puntos: pts(0, 6, (i) => i) })]);
    expect("error" in r && r.error).toMatch(/empieza en cero/);
  });
  it("declara los organismos que combina", () => {
    const r = comparar([serie({ clave: "a", fuente: "BCRA" }), serie({ clave: "b", fuente: "INDEC", unidad: "%" })]);
    expect("vista" in r && r.vista.combina).toEqual(["BCRA", "INDEC"]);
  });
  it("una sola serie se muestra tal cual", () => {
    const r = comparar([serie({ clave: "sola" })]);
    expect("vista" in r && r.vista.titulo).toBe("sola");
  });
});
