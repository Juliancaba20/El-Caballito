import { describe, expect, it } from "vitest";
import { etiqueta, frecuenciaDe } from "@/lib/fechas";

describe("etiqueta", () => {
  it("mes", () => expect(etiqueta("2026-03-01", "mes")).toBe("mar 2026"));
  it("trimestre", () => expect(etiqueta("2026-07-01", "trimestre")).toBe("3.º trim. 2026"));
  it("semestre", () => { expect(etiqueta("2026-01-01", "semestre")).toBe("1.º sem. 2026"); expect(etiqueta("2026-09-01", "semestre")).toBe("2.º sem. 2026"); });
  it("año", () => expect(etiqueta("2026-12-31", "año")).toBe("2026"));
  it("día", () => expect(etiqueta("2026-12-05", "dia")).toBe("5 dic 2026"));
  it("tolera fechas con hora", () => expect(etiqueta("2026-12-05T00:00:00", "dia")).toBe("5 dic 2026"));
});

describe("frecuenciaDe", () => {
  it.each([["day", "dia"], ["R/P1D", "dia"], ["month", "mes"], ["R/P1M", "mes"], ["quarter", "trimestre"], ["R/P6M", "semestre"], ["year", "año"]])("%s -> %s", (e, r) => expect(frecuenciaDe(e)).toBe(r));
  it("sin dato asume mensual", () => expect(frecuenciaDe(undefined)).toBe("mes"));
});
