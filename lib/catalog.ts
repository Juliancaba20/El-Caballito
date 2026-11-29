export type Seccion = {
  slug: string;
  titulo: string;
  pregunta: string;
  resumen: string;
};

export type Tabla = {
  id: string; // nombre de la tabla en api.indec.gob.ar/v1
  titulo: string;
  explicacion: string;
  seccion: string;
};

export const secciones: Seccion[] = [
  { slug: "precios", titulo: "Precios", pregunta: "¿Cuánto suben los precios?", resumen: "Inflación, precios mayoristas, costo de la construcción y canastas básicas." },
  { slug: "actividad", titulo: "Actividad económica", pregunta: "¿Cómo está la economía?", resumen: "Qué tanto produce el país en general, por sector y en industria y minería." },
  { slug: "comercio-exterior", titulo: "Comercio exterior", pregunta: "¿Qué vendemos y qué compramos al mundo?", resumen: "Exportaciones e importaciones por producto y país." },
  { slug: "trabajo-y-pobreza", titulo: "Trabajo y pobreza", pregunta: "¿Cómo viven los hogares?", resumen: "Empleo, desempleo, pobreza, indigencia y salarios." },
  { slug: "poblacion", titulo: "Población", pregunta: "¿Cuántos somos y cuántos seremos?", resumen: "Estimaciones y proyecciones por provincia, departamento, sexo y edad." },
  { slug: "obras-publicas", titulo: "Obras públicas", pregunta: "¿Cuánto cambia el costo de las obras del Estado?", resumen: "Redeterminación de precios de los contratos de obra pública." },
];

export const tablas: Tabla[] = [
  { id: "ipc_nacional", titulo: "Inflación (IPC)", explicacion: "Cuánto cambian los precios que pagan los hogares, por rubro y región.", seccion: "precios" },
  { id: "sipm_precios_mayoristas", titulo: "Precios mayoristas", explicacion: "Cuánto cambian los precios a los que se venden los productos entre empresas.", seccion: "precios" },
  { id: "icc_precios_construccion", titulo: "Costo de la construcción", explicacion: "Cuánto cuesta construir: materiales, mano de obra y gastos generales.", seccion: "precios" },
  { id: "valorizacion_canastas_cba_cbt", titulo: "Canastas básicas", explicacion: "Cuánto dinero hace falta para no ser indigente (CBA) ni pobre (CBT).", seccion: "precios" },
  { id: "canasta-crianza", titulo: "Canasta de crianza", explicacion: "Cuánto cuesta criar a un niño o niña según su edad.", seccion: "precios" },
  { id: "estimador-mensual-de-actividad-economica-nivel-general", titulo: "Actividad económica (EMAE)", explicacion: "Una medida mensual de cuánto crece o cae la economía en total.", seccion: "actividad" },
  { id: "estimador-mensual-de-actividad-economica-sectores", titulo: "Actividad por sector", explicacion: "La misma medida, separada por sector: agro, industria, comercio y más.", seccion: "actividad" },
  { id: "ipi_manufacturero", titulo: "Industria", explicacion: "Cuánto producen las fábricas del país.", seccion: "actividad" },
  { id: "ipi_minero", titulo: "Minería", explicacion: "Cuánto produce la minería, incluyendo petróleo y gas.", seccion: "actividad" },
  { id: "comercio_exterior_exportacion_bienes", titulo: "Exportaciones", explicacion: "Qué productos vende Argentina al exterior y a qué países.", seccion: "comercio-exterior" },
  { id: "comercio_exterior_importacion_bienes", titulo: "Importaciones", explicacion: "Qué productos compra Argentina al exterior y de qué países.", seccion: "comercio-exterior" },
  { id: "comercio_exterior_nomenclaturas", titulo: "Códigos de comercio exterior", explicacion: "La tabla que traduce los códigos de rubros y países a nombres.", seccion: "comercio-exterior" },
  { id: "mercado_trabajo_eph", titulo: "Empleo y desempleo", explicacion: "Qué porcentaje de personas trabaja, busca trabajo o está sin empleo.", seccion: "trabajo-y-pobreza" },
  { id: "pobreza_eph", titulo: "Pobreza e indigencia", explicacion: "Qué porcentaje de personas y hogares no llega a cubrir sus necesidades básicas.", seccion: "trabajo-y-pobreza" },
  { id: "indice_salarios", titulo: "Salarios", explicacion: "Cuánto cambian los sueldos del sector público y privado.", seccion: "trabajo-y-pobreza" },
  { id: "proyecciones_poblacion_nacional_2022_2040", titulo: "Población del país", explicacion: "Cuántas personas habrá en el país hasta 2040, por sexo y edad.", seccion: "poblacion" },
  { id: "proyecciones_poblacion_jurisdiccion_2022_2040", titulo: "Población por provincia", explicacion: "Cuántas personas habrá en cada provincia hasta 2040, por sexo y edad.", seccion: "poblacion" },
  { id: "estimaciones_poblacion_departamento_2022_2035", titulo: "Población por departamento", explicacion: "Cuántas personas viven en cada departamento, por sexo, hasta 2035.", seccion: "poblacion" },
  { id: "redeterminacion_precios_contratos_obras_publicas", titulo: "Costo de obras públicas", explicacion: "Cómo se actualizan los precios de los contratos de obra del Estado.", seccion: "obras-publicas" },
];

export const tablasDe = (slug: string) => tablas.filter((t) => t.seccion === slug);
