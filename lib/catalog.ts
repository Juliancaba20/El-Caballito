export type Seccion = { slug: string; titulo: string; resumen: string };

export type Tabla = { id: string; titulo: string; explicacion: string; seccion: string };

export const secciones: Seccion[] = [
  { slug: "precios", titulo: "Precios", resumen: "Inflación mensual e interanual, precios mayoristas, costo de la construcción y canastas básicas." },
  { slug: "actividad-economica", titulo: "Actividad económica", resumen: "Producción total del país, por sector, industria y minería." },
  { slug: "comercio-exterior", titulo: "Comercio exterior", resumen: "Exportaciones e importaciones por rubro, país de destino y uso." },
  { slug: "trabajo-y-pobreza", titulo: "Trabajo y pobreza", resumen: "Pobreza, indigencia, desocupación, empleo formal e informal y salarios." },
  { slug: "poblacion", titulo: "Población", resumen: "Habitantes por provincia y departamento, y proyecciones a futuro." },
  { slug: "argentina-en-el-mundo", titulo: "Argentina en el mundo", resumen: "Cómo está la Argentina frente a Brasil, Chile y México, con datos del Banco Mundial y proyecciones del FMI." },
  { slug: "obras-publicas", titulo: "Obras públicas", resumen: "Cómo cambian los costos de las obras del Estado." },
  { slug: "dolar-y-reservas", titulo: "Dólar y reservas", resumen: "Dólar oficial y paralelos día a día, comparación con la inflación, reservas y compras de dólares del Banco Central." },
  { slug: "dinero-y-tasas", titulo: "Dinero y tasas", resumen: "Base monetaria, tasas de interés, depósitos, préstamos, riesgo país e inflación esperada." },
  { slug: "cuentas-del-estado", titulo: "Cuentas del Estado", resumen: "Recaudación de impuestos y deuda pública." },
];

export const tablas: Tabla[] = [
  { id: "ipc_nacional", titulo: "Inflación (IPC)", explicacion: "Variación de los precios que pagan los hogares, por rubro y región.", seccion: "precios" },
  { id: "sipm_precios_mayoristas", titulo: "Precios mayoristas", explicacion: "Variación de los precios mayoristas y de productor.", seccion: "precios" },
  { id: "icc_precios_construccion", titulo: "Costo de la construcción", explicacion: "Costo de materiales, mano de obra y gastos generales.", seccion: "precios" },
  { id: "valorizacion_canastas_cba_cbt", titulo: "Canastas básicas", explicacion: "Valor de la canasta básica alimentaria (CBA) y total (CBT).", seccion: "precios" },
  { id: "canasta-crianza", titulo: "Canasta de crianza", explicacion: "Costo de criar a un niño o niña según su edad.", seccion: "precios" },
  { id: "estimador-mensual-de-actividad-economica-nivel-general", titulo: "Actividad económica (EMAE)", explicacion: "Medida mensual del nivel de actividad de toda la economía.", seccion: "actividad-economica" },
  { id: "estimador-mensual-de-actividad-economica-sectores", titulo: "Actividad por sector", explicacion: "La misma medida, separada por sector productivo.", seccion: "actividad-economica" },
  { id: "ipi_manufacturero", titulo: "Industria", explicacion: "Producción de las fábricas del país.", seccion: "actividad-economica" },
  { id: "ipi_minero", titulo: "Minería", explicacion: "Producción minera, incluyendo petróleo y gas.", seccion: "actividad-economica" },
  { id: "comercio_exterior_exportacion_bienes", titulo: "Exportaciones", explicacion: "Productos que Argentina vende al exterior y países de destino.", seccion: "comercio-exterior" },
  { id: "comercio_exterior_importacion_bienes", titulo: "Importaciones", explicacion: "Productos que Argentina compra al exterior y países de origen.", seccion: "comercio-exterior" },
  { id: "comercio_exterior_nomenclaturas", titulo: "Códigos de comercio exterior", explicacion: "Traducción de códigos de rubros y países a nombres.", seccion: "comercio-exterior" },
  { id: "mercado_trabajo_eph", titulo: "Empleo y desempleo", explicacion: "Tasas de actividad, empleo y desocupación.", seccion: "trabajo-y-pobreza" },
  { id: "pobreza_eph", titulo: "Pobreza e indigencia", explicacion: "Porcentaje de personas y hogares bajo la línea de pobreza e indigencia.", seccion: "trabajo-y-pobreza" },
  { id: "indice_salarios", titulo: "Salarios", explicacion: "Variación de los salarios del sector público y privado.", seccion: "trabajo-y-pobreza" },
  { id: "proyecciones_poblacion_nacional_2022_2040", titulo: "Población del país", explicacion: "Proyección de habitantes hasta 2040, por sexo y edad.", seccion: "poblacion" },
  { id: "proyecciones_poblacion_jurisdiccion_2022_2040", titulo: "Población por provincia", explicacion: "Proyección de habitantes por provincia hasta 2040.", seccion: "poblacion" },
  { id: "estimaciones_poblacion_departamento_2022_2035", titulo: "Población por departamento", explicacion: "Estimación de habitantes por departamento hasta 2035.", seccion: "poblacion" },
  { id: "redeterminacion_precios_contratos_obras_publicas", titulo: "Costo de obras públicas", explicacion: "Actualización de precios de los contratos de obra pública.", seccion: "obras-publicas" },
];

export const tablasDe = (slug: string) => tablas.filter((t) => t.seccion === slug);
