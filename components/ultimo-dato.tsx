"use client";

import { useEffect, useState } from "react";

// Días tras los cuales un dato se considera atrasado, según cada cuánto se publica.
const MAXIMO: Record<string, number> = { dia: 10, mes: 75, trimestre: 160, semestre: 260, año: 500 };

export function UltimoDato({ iso, frec }: { iso: string; frec: string }) {
  const [dias, setDias] = useState<number | null>(null);
  useEffect(() => { setDias(Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86400000))); }, [iso]);
  const fecha = new Date(`${iso}T12:00:00`).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
  const atrasado = dias !== null && dias > (MAXIMO[frec] ?? 75);
  return (
    <p className={`mt-1 text-xs ${atrasado ? "font-medium text-ink" : "text-muted"}`}>
      Último dato publicado por la fuente: {fecha}{dias !== null && dias > 1 ? ` (hace ${dias} días)` : ""}.
      {atrasado && " La fuente todavía no publicó datos más recientes."}
    </p>
  );
}
