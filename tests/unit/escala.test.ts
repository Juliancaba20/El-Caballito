import { describe, expect, it } from "vitest";
import { marcas } from "@/lib/escala";

describe("marcas del eje vertical", () => {
  it("el caso que fallaba: un pico de 27,5 queda dentro del eje", () => {
    const t = marcas(0, 27.5);
    expect(t[t.length - 1]).toBeGreaterThanOrEqual(27.5);
  });
  it("siempre cubre el rango, en cualquier magnitud (incluye valores enormes)", () => {
    for (const max of [0.07, 1, 9.99, 27.5, 312.6, 5_000, 46_092, 21_600_000, 947_812_173, 1e12]) {
      const t = marcas(0, max);
      expect(t[0]).toBeLessThanOrEqual(0);
      expect(t[t.length - 1]).toBeGreaterThanOrEqual(max);
      expect(t.length).toBeLessThanOrEqual(9);
    }
  });
  it("cubre rangos con valores negativos", () => {
    const t = marcas(-26.8, 11);
    expect(t[0]).toBeLessThanOrEqual(-26.8);
    expect(t[t.length - 1]).toBeGreaterThanOrEqual(11);
  });
  it("las marcas son crecientes y equidistantes", () => {
    const t = marcas(0, 1234), d = t[1] - t[0];
    t.slice(1).forEach((v, i) => { expect(v).toBeGreaterThan(t[i]); expect(v - t[i]).toBeCloseTo(d, 8); });
  });
  it("tolera un rango nulo", () => expect(marcas(5, 5).length).toBeGreaterThan(1));
  it("no acumula errores de decimales", () => marcas(0, 0.7).forEach((v) => expect(String(v).length).toBeLessThan(8)));
});
