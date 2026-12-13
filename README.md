# El Caballito

La situación de la Argentina en datos: inflación, pobreza, empleo, actividad, dólar, comercio exterior y más, con información oficial. Next.js 16 · Tailwind 4 · Vercel.

## Puesta en marcha (primera vez)
1. Cree un repositorio vacío en GitHub y suba todo el contenido de esta carpeta (`git init`, `git add .`, `git commit -m "El Caballito"`, `git branch -M main`, `git remote add origin <url>`, `git push -u origin main`). El archivo `.env.local` no se sube (está en `.gitignore`).
2. En GitHub, en *Settings → Secrets and variables → Actions*, cree el secreto `INDEC_API_TOKEN` con su token del INDEC.
3. Importe el repositorio en Vercel (plan gratuito); no hace falta ninguna variable de entorno.
4. En la pestaña *Actions* de GitHub, ejecute a mano **Actualizar datos** una vez (*Run workflow*): descarga las series del Banco Central, datos.gob.ar y demás fuentes. Después se actualiza sola.

## Empezar
```bash
npm install
cp .env.example .env.local   # completar INDEC_API_TOKEN
npm run dev
```

## Datos y fuentes
| Fuente | Qué aporta | Comando |
|---|---|---|
| INDEC (Catálogo API-INDEC, con token) | precios, actividad, comercio exterior, trabajo, población | `npm run datos` |
| Banco Central (APIs Estadísticas Cambiarias v1.0 y Monetarias v4.0) | dólar oficial, bandas, reservas, tasas, base monetaria, ICL, UVA | `npm run series` |
| datos.gob.ar (Series de Tiempo) | recaudación, resultado fiscal, PIB, salarios, energía y más | `npm run series` |
| Banco Mundial y FMI | comparación con Brasil, Chile y México; proyecciones | `npm run series` |
| ArgentinaDatos.com (**no oficial**) | dólar blue, MEP, CCL y riesgo país | `npm run series` |

- `npm run datos`: todo, incluyendo las tablas del INDEC (se guardan en `data/raw/`, que no se sube a git).
- `npm run series`: todo menos el INDEC (no necesita `data/raw`).
- `npm run vistas`: solo regenera las vistas del INDEC desde `data/raw`.
- `npm run series:buscar -- "tipo de cambio"`: busca ids de series en datos.gob.ar.
- `npm run bcra:buscar -- "reservas"`: lista las variables del Banco Central cuya descripción contiene el texto.
- Cada serie de `config/series.json` declara su fuente principal (`bcra` o `mercado`) y, si corresponde, un respaldo en datos.gob.ar (`buscar`). La que se usó queda en `config/series-elegidas.json`. Las que no se encuentran se omiten y la consola explica por qué.
- Cada gráfico muestra la fecha del último dato publicado por su fuente y avisa cuando está atrasado.

La actualización corre en GitHub Actions: completa a diario y, en días hábiles, dos veces más solo con el dólar, el Banco Central y el mercado. Solo guarda cambios si los datos cambiaron.
El sitio nunca consulta al INDEC ni al BCRA: lee los archivos guardados. El Explorador de series sí consulta datos.gob.ar, con caché de un día.

## Pruebas
- `npm test`: pruebas unitarias (formatos, escalas, reglas de selección de series con casos reales, gráficos combinados, integridad de los datos publicados).
- `npm run test:e2e`: pruebas en navegador (carga de todas las páginas, pantallas de 375 y 1920 px, modo oscuro, teclado, mapas y accesibilidad WCAG 2.2 AA en claro y oscuro). Requiere `npx playwright install chromium` la primera vez.
- Se ejecutan solas en GitHub en cada cambio de código (`.github/workflows/ci.yml`).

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
