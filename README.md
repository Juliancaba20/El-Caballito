# El Caballito

Los datos públicos del INDEC, explicados de forma clara. Next.js 16 · Tailwind 4 · Vercel.

## Empezar
```bash
npm install
cp .env.example .env.local   # completar INDEC_API_TOKEN
npm run dev
```

## Datos
`npm run datos` descarga las 19 tablas a `data/raw/` (ignorado por git) y prepara las vistas explicadas (`data/vistas.json`). Si ya descargó los datos, `npm run vistas` solo regenera las vistas.
La actualización diaria corre en GitHub Actions con el secreto `INDEC_API_TOKEN`.

## Seguridad
El token es personal. Va solo en `.env.local`, en los *Secrets* de GitHub y en las *Environment Variables* de Vercel. Nunca en el código.

## Etapas
1. Fundaciones, diseño y catálogo (hecho)
2. Descarga de las 19 tablas y vistas explicadas, 28 vistas (hecho)
3. Explorador completo de tablas grandes (Parquet + DuckDB)
4. Mapas (Georef) y series de datos.gob.ar
5. Pruebas, accesibilidad y rendimiento
