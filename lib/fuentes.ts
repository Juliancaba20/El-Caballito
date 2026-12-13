// Fuentes de datos que usa el sitio. Se muestra en /metodologia y se verifica en las pruebas.
export type Fuente = {
  nombre: string;
  tipo: "Oficial" | "Oficial internacional" | "No oficial" | "Cartografía";
  direccion: string;
  aporta: string;
  acceso: string;
};

export const FUENTES: Fuente[] = [
  { nombre: "INDEC · Catálogo API-INDEC", tipo: "Oficial", direccion: "https://api.indec.gob.ar/v1",
    aporta: "Inflación, precios mayoristas, costo de la construcción, canastas, actividad económica (EMAE), industria, minería, exportaciones e importaciones, empleo, pobreza, salarios, población por provincia y departamento, costos de obras públicas.",
    acceso: "API con token personal gratuito; en etapa beta. Se descarga una vez por día." },
  { nombre: "BCRA · API Estadísticas Cambiarias v1.0", tipo: "Oficial", direccion: "https://api.bcra.gob.ar/estadisticascambiarias/v1.0",
    aporta: "Cotización diaria del dólar oficial.", acceso: "API pública sin clave." },
  { nombre: "BCRA · API Estadísticas Monetarias v4.0", tipo: "Oficial", direccion: "https://api.bcra.gob.ar/estadisticas/v4.0",
    aporta: "Reservas internacionales, base monetaria, tasas BADLAR y TAMAR, UVA, índice de alquileres (ICL), bandas cambiarias, dólar minorista e inflación esperada (REM), cuando están disponibles.", acceso: "API pública sin clave." },
  { nombre: "Datos Argentina · API de Series de Tiempo", tipo: "Oficial", direccion: "https://apis.datos.gob.ar/series/api",
    aporta: "Recaudación, resultado fiscal, PIB, salario mínimo, haber mínimo jubilatorio, producción de gas, cemento y otras series de distintos organismos nacionales. También alimenta la búsqueda del comparador.",
    acceso: "API pública sin clave. Cada serie la publica y actualiza su organismo, con el atraso que tenga." },
  { nombre: "Banco Mundial · API de Indicadores v2", tipo: "Oficial internacional", direccion: "https://api.worldbank.org/v2",
    aporta: "Comparaciones de inflación, crecimiento, desempleo y PIB por habitante entre Argentina, Brasil, Chile y México.", acceso: "API pública sin clave." },
  { nombre: "FMI · DataMapper (World Economic Outlook)", tipo: "Oficial internacional", direccion: "https://www.imf.org/external/datamapper/api/v1",
    aporta: "Proyecciones de inflación, crecimiento y desempleo para la Argentina y datos de deuda pública de los cuatro países.", acceso: "API pública sin clave." },
  { nombre: "ArgentinaDatos.com", tipo: "No oficial", direccion: "https://api.argentinadatos.com",
    aporta: "Dólar blue, MEP y contado con liquidación, y riesgo país. Son datos de mercado que ningún organismo publica por API.", acceso: "API pública de un proyecto comunitario: puede cambiar o dejar de funcionar sin aviso." },
  { nombre: "IGN · límites de departamentos (repositorio mgaitan/departamentos_argentina)", tipo: "Cartografía", direccion: "https://github.com/mgaitan/departamentos_argentina",
    aporta: "Trazado de provincias y departamentos para los mapas. Es de una versión anterior: Lezama, Tolhuin y la Antártida Argentina no tienen polígono.", acceso: "Se procesó una sola vez; no se consulta en tiempo real." },
];
