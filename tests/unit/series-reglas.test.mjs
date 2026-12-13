import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { LIMITE_POR_FRECUENCIA, evaluarCampo, frecDe } from "../../scripts/series-reglas.mjs";

const config = Object.fromEntries(JSON.parse(readFileSync("config/series.json", "utf8")).map((c) => [c.clave, c]));
const ok = (clave, campo) => expect(evaluarCampo(campo, config[clave])).toBeNull();
const no = (clave, campo) => expect(evaluarCampo(campo, config[clave])).not.toBeNull();

// Casos reales observados en las descargas del proyecto.
describe("selección de series de datos.gob.ar: casos reales", () => {
  it("dólar oficial: acepta la referencia A 3500 y rechaza el dólar de una casa de cambio", () => {
    ok("dolar_oficial", { title: "dolar_referencia_com_3500", description: 'Dólar Referencia Comunicación "A" 3500 (Mayorista)', units: "Pesos" });
    no("dolar_oficial", { title: "tc_ars_dolar_ibcambio_electronico_venta_13hs", description: "Tipo de cambio ARS/USD. IB Cambio. Electronico. Venta. 13hs.", units: "Pesos corrientes" });
  });
  it("PIB: acepta la serie «pib» y rechaza el PIB agrícola del ganado vacuno", () => {
    ok("pib", { title: "pib", description: "Producto interno bruto", units: "Millones de Pesos" });
    no("pib", { title: "pib_agric_ganado_vacuno", description: "PIB Agrícola. Ganado Vacuno", units: "Millones de pesos" });
  });
  it("recaudación: solo el total, no Aduana ni variaciones", () => {
    ok("recaudacion", { title: "total_recaudacion", description: "Total recaudación. Anuales", units: "Millones de pesos" });
    no("recaudacion", { title: "subtotal_dga", description: "Subtotal DGA", units: "Millones de pesos" });
    no("recaudacion", { title: "total_recaudacion_var_ia", description: "Total recaudación. Variación interanual", units: "Variación interanual" });
    no("recaudacion", { title: "seguridad_social", description: "Recaudación seguridad social", units: "Millones de pesos" });
  });
  it("base monetaria: rechaza el rescate de cuasimonedas aunque comparta dataset", () => {
    no("base_monetaria", { title: "rescate_cuasimonedas", description: "Rescate de Cuasimonedas", units: "En millones de pesos" });
    ok("base_monetaria", { title: "base_monetaria_circulacion_monetaria_total", description: "Base monetaria. Circulación monetaria total. Promedios mensuales en millones de pesos", units: "Millones de pesos" });
  });
  it("compras del BCRA: no confunde con el dólar blue ni con «tesoro», pero sí con compras netas totales", () => {
    no("compras_bcra", { title: "dolar_blue_venta", description: "Dólar blue venta", units: "Pesos" });
    ok("compras_bcra", { title: "compras_netas_divisas_total", description: "Compras netas de divisas. Total", units: "Millones de dólares" });
    ok("compras_bcra", { title: "compras_netas_divisas_al_tesoro_nacional", description: "Compras netas de divisas al Tesoro Nacional", units: "Millones de dólares" });
    no("compras_bcra", { title: "compras_netas_oro", description: "Compras netas de oro del BCRA", units: "Millones de dólares" });
  });
  it("los filtros de palabras funcionan con nombres que usan guiones bajos", () => {
    ok("dolar_ccl", { title: "dolar_ccl", description: "Cotización", units: "Pesos" });
    ok("dolar_mep", { title: "dolar_mep", description: "Cotización", units: "Pesos" });
    no("dolar_ccl", { title: "ccl_galicia", description: "Acción del Banco Galicia", units: "Pesos" });
  });
  it("salario mínimo: no toma el valor por hora ni por día", () => {
    ok("salario_minimo", { title: "salario_minimo_vital_movil_mensual", description: "Salario mínimo, vital y móvil desde 1988. Mensual.", units: "Pesos corrientes" });
    no("salario_minimo", { title: "salario_minimo_vital_movil_diario", description: "Salario mínimo, vital y móvil diario", units: "Pesos corrientes" });
    no("salario_minimo", { title: "salario_minimo_vital_movil_hora", description: "Salario mínimo, vital y móvil por hora", units: "Pesos corrientes" });
  });
});

// Series que SÍ se habían elegido mal en el sitio publicado.
describe("series elegidas por error en una ejecución real", () => {
  it("petróleo: rechaza la producción de una sola empresa", () => {
    no("petroleo", { title: "produccion_petroleo_crudo_ypf_sa", description: "Producción de Petróleo Crudo YPF S.A.", units: "Metros Cúbicos" });
    ok("petroleo", { title: "produccion_petroleo_crudo", description: "Producción de petróleo crudo. Total del país", units: "Metros cúbicos" });
  });
  it("energía eléctrica: rechaza una distribuidora provincial", () => {
    no("energia_electrica", { title: "empresa_jujenia_de_energia_sa", description: "Demanda por Distribuidora (Principales Empresas) EMPRESA JUJENIA DE ENERGIA SA", units: "GWh" });
    ok("energia_electrica", { title: "demanda_total_energia_electrica", description: "Demanda total de energía eléctrica", units: "GWh" });
  });
  it("trabajadores registrados: rechaza el gasto en jubilaciones", () => {
    no("trabajo_registrado", { title: "jubilaciones_pensiones_sist_int_previsional_argentino", description: "GPN en Jubilaciones y Pensiones del SIPA. Devengado mensual .", units: "Millones de pesos" });
    ok("trabajo_registrado", { title: "trabajadores_registrados_total", description: "Trabajadores registrados en el SIPA. Total", units: "Personas" });
  });
});

describe("tolerancia de antigüedad", () => {
  it("las series diarias toleran menos atraso que las trimestrales", () => expect(LIMITE_POR_FRECUENCIA.dia).toBeLessThan(LIMITE_POR_FRECUENCIA.trimestre));
  it("una serie trimestral fechada al inicio del trimestre no se descarta de más", () => expect(LIMITE_POR_FRECUENCIA.trimestre).toBeGreaterThan(300));
  it("reconoce frecuencias de la API", () => { expect(frecDe("R/P3M")).toBe("trimestre"); expect(frecDe("day")).toBe("dia"); });
});

describe("configuración de series", () => {
  it("todas las expresiones regulares son válidas y cada serie tiene lo necesario", () => {
    for (const c of Object.values(config)) {
      for (const k of ["exigir", "exigirTitulo", "excluir", "exigirUnidad"]) if (c[k]) expect(() => new RegExp(c[k], "i"), `${c.clave}.${k}`).not.toThrow();
      for (const k of ["buscar", "excluir"]) if (c.bcra?.[k]) for (const t of [].concat(c.bcra[k])) expect(() => new RegExp(t, "i"), `${c.clave}.bcra.${k}`).not.toThrow();
      expect(c.titulo && c.grafico && c.frase && c.seccion, c.clave).toBeTruthy();
      expect(c.buscar || c.bcra || c.mercado, `${c.clave} necesita una fuente`).toBeTruthy();
      if (c.buscar) expect(c.exigir, `${c.clave} necesita "exigir"`).toBeTruthy();
    }
  });
  it("no hay claves repetidas", () => {
    const claves = JSON.parse(readFileSync("config/series.json", "utf8")).map((c) => c.clave);
    expect(new Set(claves).size).toBe(claves.length);
  });
});
