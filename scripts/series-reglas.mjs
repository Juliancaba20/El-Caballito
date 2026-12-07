// Reglas para decidir si una serie de datos.gob.ar corresponde al tema buscado. Se usan en fetch-series.mjs y en las pruebas.

// Atraso máximo (en días) aceptable del último dato, según la frecuencia. Una serie más vieja se considera abandonada.
export const LIMITE_POR_FRECUENCIA = { dia: 90, mes: 240, trimestre: 420, semestre: 600, año: 900 };

export const frecDe = (t = "") => (/day|P1D/i.test(t) ? "dia" : /quarter|P3M/i.test(t) ? "trimestre" : /semester|P6M/i.test(t) ? "semestre" : /year|P1Y/i.test(t) ? "año" : "mes");

// Devuelve null si la serie cumple, o {motivo, tema}. "exigir" mira título y descripción; "excluir" y "exigirTitulo", solo el título.
export function evaluarCampo(campo, c) {
  const t = `${campo.title ?? ""} ${campo.description ?? ""}`, titulo = String(campo.title ?? campo.description ?? "");
  if (!new RegExp(c.exigir, "i").test(t)) return { motivo: "no coincide con el tema", tema: false };
  if (c.exigirTitulo && !new RegExp(c.exigirTitulo, "i").test(titulo)) return { motivo: `el nombre no incluye «${c.exigirTitulo}»`, tema: true };
  if (c.excluir && new RegExp(c.excluir, "i").test(titulo)) return { motivo: "nombre excluido", tema: true };
  if (c.exigirUnidad && campo.units !== undefined && !new RegExp(c.exigirUnidad, "i").test(`${campo.units} ${t}`)) return { motivo: `unidad no válida (${campo.units})`, tema: true };
  return null;
}
