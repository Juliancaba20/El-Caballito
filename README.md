# El Caballito

Los datos públicos del INDEC, explicados de forma clara. Next.js 16 · Tailwind 4 · Vercel.

## Empezar
```bash
npm install
cp .env.example .env.local   # completar INDEC_API_TOKEN
npm run dev
```

## Datos
- `npm run datos`: descarga las 19 tablas del INDEC (`data/raw/`, no se sube a git), las series de datos.gob.ar (`data/series/`) y prepara las vistas (`data/vistas.json`).
- `npm run series`: solo las series de datos.gob.ar y las vistas (no vuelve a bajar el INDEC).
- `npm run vistas`: solo regenera las vistas.
- `npm run series:buscar -- "tipo de cambio"`: busca ids de series en datos.gob.ar. Para sumar una serie, agréguela a `config/series.json`.
- Qué serie se usó en cada caso queda registrado en `config/series-elegidas.json`.

La actualización diaria corre en GitHub Actions (secreto `INDEC_API_TOKEN`) y solo guarda cambios si los datos cambiaron.
El sitio nunca consulta al INDEC: lee los archivos guardados. El Explorador de series sí consulta datos.gob.ar, con caché de un día.

## Mapas
`public/geo/` contiene los mapas de provincias y departamentos (ya generados). Solo hace falta regenerarlos si cambia la fuente: ver `scripts/geo/generar-geometria.mjs` y `data/geo/fuente/LEEME.txt`.

## Qué series se muestran
`config/series.json` lista las series de datos.gob.ar. Cada una se busca por tema, se valida (nombre, unidad, datos recientes) y la elegida queda en `config/series-elegidas.json`. Las que no se encuentran se omiten y la consola explica por qué.

## Actualizar el proyecto con una versión nueva
Antes de copiar los archivos nuevos, ejecute `npm run limpiar` (borra carpetas que ya no se usan, como `app/[seccion]` y `app/catalogo`). Windows no elimina lo viejo al copiar encima, y esas carpetas hacen fallar la compilación en Vercel. No toque `data`, `config`, `.git` ni `.env.local`.

## Seguridad
El token es personal. Va solo en `.env.local` y en los *Secrets* de GitHub. Nunca en el código.

## Etapas
1. Fundaciones, diseño y catálogo (hecho)
2. Descarga de las 19 tablas y vistas explicadas (hecho)
3. Integración de datos.gob.ar y explorador de series (esta versión)
4. Mapas (Georef) y más series elegidas
5. Pruebas, accesibilidad y rendimiento
