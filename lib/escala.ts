// Marcas "redondas" para el eje vertical que SIEMPRE cubren todo el rango de los datos
// (el último valor nunca queda por encima de la última marca).
export function marcas(min: number, max: number, n = 4): number[] {
  if (!(max > min)) max = min + 1;
  const paso0 = (max - min) / n;
  const mag = 10 ** Math.floor(Math.log10(paso0));
  const norm = paso0 / mag;
  const paso = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const ini = Math.floor(min / paso + 1e-9) * paso;
  const out: number[] = [];
  for (let i = 0; i < 60; i++) {
    const v = Number((ini + paso * i).toFixed(10));
    out.push(v);
    if (v >= max - paso * 1e-9) break;
  }
  return out;
}
