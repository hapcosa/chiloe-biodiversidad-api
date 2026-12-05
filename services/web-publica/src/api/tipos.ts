// Contratos públicos de especies-api que consume el portal. Es un espejo
// parcial: solo los campos que se muestran, para que un cambio del backend no
// obligue a reescribir la vista entera.

export const REINOS = ['animalia', 'plantae', 'fungi', 'protista', 'monera'] as const;
export type Reino = (typeof REINOS)[number];

export type LicenciaFoto =
  | 'cc-by'
  | 'cc-by-sa'
  | 'cc-by-nc'
  | 'cc0'
  | 'todos-los-derechos-reservados';

export interface CreditoFoto {
  autor?: string;
  licencia?: string;
  url_origen?: string;
}

export interface Especie {
  id: number;
  reino: Reino;
  genero_id: number;
  genero_nombre?: string;
  nombre_cientifico: string;
  nombre_comun: string;
  autor_cientifico: string;
  descripcion: string;
  habitat: string;
  distribucion_chiloe: string;
  endemica: boolean;
  estado_conservacion: string;
  fuentes: unknown[];
  geo_lat: number | null;
  geo_lng: number | null;
  atributos_especificos: Record<string, unknown>;
  foto_portada_key: string | null;
  fotos_keys: string[];
  fotos_creditos: Record<string, CreditoFoto>;
  imagenes_urls: string[];
  estado: 'borrador' | 'publicada';
  fecha_publicacion: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export type GradoIdentificacion = 'sin_identificar' | 'en_discusion' | 'investigacion';

export interface Avistamiento {
  id: number;
  especie_id: number | null;
  reino: Reino;
  nombre_sugerido: string | null;
  descripcion: string | null;
  foto_key: string;
  foto_url: string | null;
  geo_lat: number;
  geo_lng: number;
  ubicacion_difuminada: boolean;
  precision_metros: number | null;
  precision_declarada: 'exacto' | 'aproximado' | 'zona';
  observado_en: string | null;
  creado_por: number | null;
  // Crédito de la foto. `autor_nombre` solo viene si el autor publicó su perfil
  // (ADR #36); `foto_licencia` null = no eligió ninguna (ADR #35).
  autor_nombre: string | null;
  foto_licencia: LicenciaFoto | null;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  visibilidad: 'privado' | 'publico';
  grado_identificacion: GradoIdentificacion;
  identificaciones_count: number;
  created_at: string | null;
}

export interface Paginacion {
  limit: number;
  offset: number;
  total: number;
}

export interface RespuestaLista<T> {
  success: boolean;
  data: T[];
  pagination?: Paginacion;
  message?: string;
}

// Contrato de salidas-service: GET /api/v1/clima (ver
// services/salidas-service/README.md).

export type NivelVeredicto = 'verde' | 'amarillo' | 'rojo';
export type FranjaClima = 'manana' | 'tarde' | 'noche';

export interface BloqueClima {
  franja: FranjaClima;
  desde: string;
  hasta: string;
  temp_min_c: number;
  temp_max_c: number;
  lluvia_mm: number;
  // Nulos en Chiloé: MET Norway solo los publica para la región nórdica.
  prob_lluvia: number | null;
  viento_kmh: number;
  rafagas_kmh: number | null;
  estado: string;
  simbolo: string;
}

export interface DiaClima {
  fecha: string;
  veredicto: { nivel: NivelVeredicto; texto: string; motivos: string[] };
  bloques: BloqueClima[];
}

export interface Clima {
  ubicacion: { lat: number; lng: number };
  actualizado: string;
  desactualizado: boolean;
  ahora: { instante?: string; temp_c: number; viento_kmh: number; estado: string; simbolo: string };
  dias: DiaClima[];
  reglas: { nivel: NivelVeredicto; condicion: string }[];
  fuente: { nombre: string; licencia: string; url: string };
}

export type TipoMarea = 'pleamar' | 'bajamar';

export interface EventoMarea {
  instante: string;
  tipo: TipoMarea;
  altura_m: number;
}

export interface Mareas {
  puerto: { id: string; nombre: string; lat: number; lng: number };
  distancia_km: number;
  eventos: EventoMarea[];
  vigente_hasta: string;
  fuente: { nombre: string; descripcion: string; url: string };
  aviso: string;
}
