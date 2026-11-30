// Los atributos específicos son un JSON libre validado por reino. La ficha
// pública los aplana para mostrarlos como una lista de datos, con etiquetas
// legibles y los enums que usa el backend traducidos.

const ETIQUETAS: Record<string, string> = {
  advertencia: 'Advertencia',
  alimentacion: 'Tipo de dieta',
  altura_promedio_m: 'Altura promedio',
  ambiente: 'Ambiente',
  clase: 'Clase',
  comestibilidad: 'Comestibilidad',
  'comportamiento.actividad': 'Actividad',
  'comportamiento.migratorio': 'Migratorio',
  'comportamiento.social': 'Vida social',
  dieta_detalle: 'Qué come',
  dominio: 'Dominio',
  epoca_reproductiva: 'Época reproductiva',
  floracion_meses: 'Meses de floración',
  forma: 'Forma',
  'fruto.comestible': 'Fruto comestible',
  'fruto.descripcion': 'Fruto',
  gram: 'Tinción de Gram',
  grupo: 'Grupo',
  importancia_ecologica: 'Importancia ecológica',
  'metabolismo.fuente_energia': 'Fuente de energía',
  'metabolismo.oxigeno': 'Relación con el oxígeno',
  morfologia: 'Morfología',
  peso_promedio_g: 'Peso promedio',
  polinizacion: 'Polinización',
  relevancia_chiloe: 'Relevancia en Chiloé',
  reproduccion: 'Reproducción',
  simbiosis: 'Modo de vida',
  sustrato: 'Sustrato',
  tamano_promedio_cm: 'Tamaño promedio',
  tamano_promedio_mm: 'Tamaño promedio',
  temporada: 'Temporada',
  tipo: 'Tipo',
  'tipo_hoja.ciclo': 'Follaje',
  'tipo_hoja.morfologia': 'Hoja',
  tipo_himenio: 'Himenio',
  tipo_planta: 'Tipo de planta',
  tipo_raiz: 'Raíz',
  usos_tradicionales: 'Usos',
};

const VALORES: Record<string, string> = {
  aerobio_estricto: 'Aerobio estricto',
  agaricomiceto: 'Agaricomiceto',
  algas_doradas: 'Algas doradas',
  algas_pardas: 'Algas pardas',
  algas_rojas: 'Algas rojas',
  algas_verdes: 'Algas verdes',
  ameboide: 'Ameboide',
  anaerobio_estricto: 'Anaerobio estricto',
  anaerobio_facultativo: 'Anaerobio facultativo',
  anemofila: 'Anemófila (viento)',
  arbol: 'Árbol',
  arbusto: 'Arbusto',
  autogama: 'Autógama',
  autotrofo: 'Autótrofo',
  bacilo: 'Bacilo',
  carnivoro: 'Carnívoro',
  carronero: 'Carroñero',
  catemeral: 'Catemeral',
  ciliado: 'Ciliado',
  coco: 'Coco',
  colonial: 'Colonial',
  comestible: 'Comestible',
  crepuscular: 'Crepuscular',
  detritivoro: 'Detritívoro',
  diatomeas: 'Diatomeas',
  dinoflagelados: 'Dinoflagelados',
  diurno: 'Diurno',
  dulceacuicola: 'Dulceacuícola',
  en_pareja: 'En pareja',
  entomofila: 'Entomófila (insectos)',
  estiercol: 'Estiércol',
  estuarino: 'Estuarino',
  filtrador: 'Filtrador',
  frugivoro: 'Frugívoro',
  granivoro: 'Granívoro',
  gregario: 'Gregario',
  helecho: 'Helecho',
  herbivoro: 'Herbívoro',
  heterotrofo: 'Heterótrofo',
  hierba: 'Hierba',
  hojarasca: 'Hojarasca',
  insectivoro: 'Insectívoro',
  invierno: 'Invierno',
  laminas: 'Láminas',
  levadura: 'Levadura',
  liquen: 'Liquen',
  marino: 'Marino',
  medicinal: 'Medicinal',
  micorrizico: 'Micorrízico',
  microaerofilo: 'Microaerófilo',
  mixotrofo: 'Mixótrofo',
  moho: 'Moho',
  no_comestible: 'No comestible',
  nectarivoro: 'Nectarívoro',
  nocturno: 'Nocturno',
  omnivoro: 'Omnívoro',
  ornamental: 'Ornamental',
  ornitofila: 'Ornitófila (aves)',
  otono: 'Otoño',
  oviparo: 'Ovíparo',
  parasito: 'Parásito',
  perenne: 'Perenne',
  piscivoro: 'Piscívoro',
  poros: 'Poros',
  primavera: 'Primavera',
  protozoos: 'Protozoos',
  quiropterofila: 'Quiropterófila (murciélagos)',
  saprofito: 'Saprófito',
  solitario: 'Solitario',
  suelo: 'Suelo',
  talo: 'Talo',
  terrestre_humedo: 'Terrestre húmedo',
  todo_el_ano: 'Todo el año',
  toxico: 'Tóxico',
  unicelular: 'Unicelular',
  verano: 'Verano',
  viviparo: 'Vivíparo',
  alimentario: 'Alimentario',
  ceremonial: 'Ceremonial',
  epifita: 'Epífita',
};

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const UNIDADES: Record<string, string> = {
  altura_promedio_m: ' m',
  peso_promedio_g: ' g',
  tamano_promedio_cm: ' cm',
  tamano_promedio_mm: ' mm',
};

const OCULTAS = new Set(['sonido_key']);

export interface AtributoMostrado {
  clave: string;
  etiqueta: string;
  valor: string;
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function etiquetaDe(ruta: string): string {
  const conocida = ETIQUETAS[ruta];
  if (conocida) return conocida;
  const hoja = ruta.split('.').pop() ?? ruta;
  return capitalizar(hoja.replace(/_/g, ' '));
}

function formatear(ruta: string, valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  if (typeof valor === 'number') return `${valor}${UNIDADES[ruta] ?? ''}`;
  if (typeof valor === 'string') return VALORES[valor] ?? capitalizar(valor);
  if (Array.isArray(valor)) {
    if (ruta === 'floracion_meses') {
      return valor
        .filter((mes): mes is number => typeof mes === 'number' && mes >= 1 && mes <= 12)
        .map((mes) => capitalizar(MESES[mes - 1] ?? ''))
        .join(', ');
    }
    return valor
      .map((item) => formatear(ruta, item))
      .filter(Boolean)
      .join(', ');
  }
  return '';
}

export function atributosDe(attrs: Record<string, unknown>): AtributoMostrado[] {
  const salida: AtributoMostrado[] = [];

  const recorrer = (objeto: Record<string, unknown>, prefijo = '') => {
    for (const [clave, valor] of Object.entries(objeto)) {
      if (OCULTAS.has(clave)) continue;
      const ruta = prefijo ? `${prefijo}.${clave}` : clave;

      if (valor !== null && typeof valor === 'object' && !Array.isArray(valor)) {
        recorrer(valor as Record<string, unknown>, ruta);
        continue;
      }

      const texto = formatear(ruta, valor);
      if (!texto) continue;
      salida.push({ clave: ruta, etiqueta: etiquetaDe(ruta), valor: texto });
    }
  };

  recorrer(attrs ?? {});
  return salida;
}
