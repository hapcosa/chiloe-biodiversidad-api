import type { GradoIdentificacion, Reino } from '../api/tipos';

export interface FichaReino {
  etiqueta: string;
  cientifico: string;
  descripcion: string;
  color: string;
}

export const REINOS_INFO: Record<Reino, FichaReino> = {
  animalia: {
    etiqueta: 'Fauna',
    cientifico: 'Animalia',
    descripcion: 'Aves, mamíferos, insectos y vida marina que habita bosques y canales.',
    color: '#b65f42',
  },
  plantae: {
    etiqueta: 'Flora',
    cientifico: 'Plantae',
    descripcion: 'Árboles, arbustos, helechos y flores del bosque templado húmedo.',
    color: '#4f7a52',
  },
  fungi: {
    etiqueta: 'Hongos',
    cientifico: 'Fungi',
    descripcion: 'Setas, líquenes y hongos que sostienen la red del bosque.',
    color: '#a97a24',
  },
  protista: {
    etiqueta: 'Protistas',
    cientifico: 'Protista',
    descripcion: 'Algas y microorganismos acuáticos, visibles sobre todo al microscopio.',
    color: '#3d7a78',
  },
  monera: {
    etiqueta: 'Moneras',
    cientifico: 'Monera',
    descripcion: 'Bacterias y cianobacterias, la vida más pequeña y omnipresente.',
    color: '#6b6488',
  },
};

export const ORDEN_REINOS: Reino[] = ['animalia', 'plantae', 'fungi', 'protista', 'monera'];

export const GRADOS: Record<GradoIdentificacion, string> = {
  sin_identificar: 'Sin identificar',
  en_discusion: 'En discusión',
  investigacion: 'Grado investigación',
};

export interface TonoConservacion {
  etiqueta: string;
  tono: 'critico' | 'peligro' | 'vulnerable' | 'atencion' | 'ok' | 'neutral';
}

// La base guarda el texto tal como lo publica la fuente (UICN o inventario
// nacional). No se normaliza a códigos para no perder el matiz original.
export function conservacion(estado: string): TonoConservacion {
  const texto = (estado || '').toLowerCase();
  if (texto.includes('crítico') || texto.includes('critico')) {
    return { etiqueta: estado, tono: 'critico' };
  }
  if (texto.includes('en peligro')) return { etiqueta: estado, tono: 'peligro' };
  if (texto.includes('vulnerable')) return { etiqueta: estado, tono: 'vulnerable' };
  if (texto.includes('casi')) return { etiqueta: estado, tono: 'atencion' };
  if (texto.includes('preocupación') || texto.includes('preocupacion')) {
    return { etiqueta: estado, tono: 'ok' };
  }
  return { etiqueta: estado || 'Sin evaluación', tono: 'neutral' };
}

export const ESTADOS_FILTRO = [
  'En Peligro Crítico',
  'En Peligro',
  'Vulnerable',
  'Casi Amenazado',
  'Preocupación Menor',
  'No Evaluada',
];
