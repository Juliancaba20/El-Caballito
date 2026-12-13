import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { secciones } from "@/lib/catalog";
import type { Vista } from "@/lib/formato";

const hayDatos = existsSync("data/vistas.json");
const vistas: Vista[] = hayDatos ? JSON.parse(readFileSync("data/vistas.json", "utf8")).vistas : [];
const geo = (n: string) => JSON.parse(readFileSync(`public/geo/${n}.json`, "utf8")) as { items: { cod: string; d: string; bb: number[] }[] };

describe.skipIf(!hayDatos)("integridad de los datos publicados (data/vistas.json)", () => {
  it("cada gráfico tiene identificador único, sección válida y textos completos", () => {
    const ids = vistas.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const v of vistas) {
      expect(secciones.map((s) => s.slug), v.id).toContain(v.seccion);
      expect(v.titulo?.length, `${v.id}: título`).toBeGreaterThan(3);
      expect(v.grafico?.length, `${v.id}: descripción del gráfico`).toBeGreaterThan(10);
      expect(v.frase?.length, `${v.id}: frase`).toBeGreaterThan(10);
    }
  });
  it("ningún texto tiene valores rotos", () => {
    for (const v of vistas) for (const t of [v.titulo, v.grafico, v.frase, v.fuente ?? ""]) expect(t, v.id).not.toMatch(/NaN|undefined|Infinity|\{[a-zA-Z]+\}|null/);
  });
  it("los títulos son datos concretos, no preguntas", () => {
    for (const v of vistas) expect(v.titulo, v.id).not.toMatch(/\?/);
  });
  it("las líneas tienen datos finitos y suficientes", () => {
    for (const v of vistas.filter((x) => x.tipo === "lineas")) {
      expect(v.series?.length, v.id).toBeGreaterThan(0);
      for (const s of v.series!) {
        expect(s.puntos.length, `${v.id}/${s.nombre}`).toBeGreaterThanOrEqual(2);
        for (const p of s.puntos) { expect(Number.isFinite(p.y), `${v.id}/${s.nombre}/${p.x}`).toBe(true); expect(p.x).toBeTruthy(); }
      }
    }
  });
  it("si un gráfico declara fechas del eje, todas sus series las usan", () => {
    for (const v of vistas.filter((x) => x.xs)) for (const s of v.series!) for (const p of s.puntos) expect(v.xs, `${v.id}/${p.x}`).toContain(p.x);
  });
  it("las barras tienen valores finitos", () => {
    for (const v of vistas.filter((x) => x.tipo === "barras")) { expect(v.barras!.length, v.id).toBeGreaterThan(0); for (const b of v.barras!) expect(Number.isFinite(b.valor), `${v.id}/${b.nombre}`).toBe(true); }
  });
  it("los mapas usan códigos que existen en la geografía", () => {
    for (const v of vistas.filter((x) => x.tipo === "mapa")) {
      const cods = new Set(geo(v.nivel!).items.map((i) => i.cod));
      for (const ind of v.indicadores!) {
        const claves = Object.keys(ind.valores);
        expect(claves.length, `${v.id}/${ind.id}`).toBeGreaterThan(20);
        const sinMapa = claves.filter((c) => !cods.has(c));
        expect(sinMapa.length, `${v.id}/${ind.id} sin polígono: ${sinMapa.join(",")}`).toBeLessThanOrEqual(5);
        for (const x of Object.values(ind.valores)) expect(Number.isFinite(x)).toBe(true);
      }
    }
  });
  it("cada fuente no oficial queda declarada como tal", () => {
    for (const v of vistas.filter((x) => /ArgentinaDatos/i.test(x.fuente ?? ""))) expect(v.fuente).toMatch(/no oficial/i);
  });
});

describe("geografía de los mapas", () => {
  it("tiene 24 jurisdicciones y más de 500 departamentos con trazado y recuadro", () => {
    expect(geo("provincias").items).toHaveLength(24);
    const d = geo("departamentos").items;
    expect(d.length).toBeGreaterThan(500);
    for (const i of [...d, ...geo("provincias").items]) { expect(i.d.startsWith("M")).toBe(true); expect(i.bb).toHaveLength(4); }
  });
});

import { FUENTES } from "@/lib/fuentes";

describe("fuentes declaradas", () => {
  it("cada fuente tiene dirección segura, qué aporta y cómo se accede", () => {
    for (const f of FUENTES) { expect(f.direccion, f.nombre).toMatch(/^https:\/\//); expect(f.aporta.length, f.nombre).toBeGreaterThan(20); expect(f.acceso.length, f.nombre).toBeGreaterThan(10); }
  });
  it("la única fuente no oficial es ArgentinaDatos y está marcada", () => {
    expect(FUENTES.filter((f) => f.tipo === "No oficial").map((f) => f.nombre)).toEqual(["ArgentinaDatos.com"]);
  });
  it("las fuentes que muestran los gráficos están incluidas en la lista", () => {
    const vistas: { fuente?: string }[] = existsSync("data/vistas.json") ? JSON.parse(readFileSync("data/vistas.json", "utf8")).vistas : [];
    const conocidas = /INDEC|BCRA|Banco Central|Datos Argentina|datos\.gob\.ar|Banco Mundial|FMI|Fondo Monetario|ArgentinaDatos|Ministerio|ANSES|MECON|Secretar/i;
    for (const v of vistas) if (v.fuente) expect(v.fuente, v.fuente).toMatch(conocidas);
  });
});
