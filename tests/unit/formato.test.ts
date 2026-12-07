import { describe, expect, it } from "vitest";
import { formato } from "@/lib/formato";

describe("formato", () => {
  it("porcentajes con una decimal y coma", () => expect(formato(2.24, "%")).toBe("2,2%"));
  it("porcentajes negativos", () => expect(formato(-1.2, "%")).toBe("-1,2%"));
  it("pesos sin decimales cuando el valor es alto", () => expect(formato(1517, "$")).toBe("$1.517"));
  it("pesos con dos decimales cuando el valor es chico", () => expect(formato(12.345, "$")).toBe("$12,35"));
  it("millones de dólares", () => expect(formato(46092, "usd")).toBe("US$ 46.092 M"));
  it("dólares por habitante", () => expect(formato(28450.4, "usd1")).toBe("US$ 28.450"));
  it("millones de pesos hasta un millón", () => expect(formato(120000, "pesosM")).toBe("$120.000 M"));
  it("millones de pesos grandes se pasan a billones", () => expect(formato(21_600_000, "pesosM")).toBe("$21,6 billones"));
  it("personas", () => expect(formato(17453039, "personas")).toBe("17.453.039"));
  it("población en millones", () => expect(formato(46.5, "millones")).toBe("46,5 millones"));
  it("número genérico", () => expect(formato(745, "num")).toBe("745"));
  it("cero", () => expect(formato(0, "$")).toBe("$0"));
});
