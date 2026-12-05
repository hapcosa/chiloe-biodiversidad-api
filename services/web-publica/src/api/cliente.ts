import type { Avistamiento, Clima, Especie, Mareas, Paginacion, RespuestaLista } from './tipos';

// Mismo origen: el portal se sirve desde el gateway (y desde el proxy de Vite
// en desarrollo).
const BASE = '';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function pedir<T>(ruta: string, signal?: AbortSignal): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, { signal });
  } catch (fallo) {
    if (fallo instanceof DOMException && fallo.name === 'AbortError') throw fallo;
    throw new ApiError(0, 'No pudimos conectar con el catálogo. Revisa la conexión.');
  }

  const texto = await respuesta.text();
  let cuerpo: unknown = null;
  if (texto) {
    try {
      cuerpo = JSON.parse(texto);
    } catch {
      cuerpo = texto;
    }
  }

  if (!respuesta.ok) {
    const mensaje =
      typeof cuerpo === 'object' && cuerpo !== null
        ? ((cuerpo as Record<string, unknown>).error ??
          (cuerpo as Record<string, unknown>).message)
        : null;
    throw new ApiError(
      respuesta.status,
      typeof mensaje === 'string' && mensaje ? mensaje : `Error ${respuesta.status}`,
    );
  }

  return cuerpo as T;
}

function query(params: Record<string, string | number | boolean | undefined | null>): string {
  const valores = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params)) {
    if (valor === undefined || valor === null || valor === '') continue;
    valores.set(clave, String(valor));
  }
  const texto = valores.toString();
  return texto ? `?${texto}` : '';
}

export interface FiltrosEspecies {
  reino?: string;
  q?: string;
  conservacion?: string;
  endemica?: boolean;
  orderby?: 'nombre_cientifico' | 'nombre_comun' | 'created_at' | 'updated_at';
  orderdir?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface FiltrosAvistamientos {
  reino?: string;
  grado_identificacion?: string;
  especie_id?: number;
  limit?: number;
  offset?: number;
}

export interface ListaEspecies {
  data: Especie[];
  paginacion: Paginacion;
}

// El contrato público devuelve arrays y objetos que en la práctica pueden
// venir nulos (fichas creadas antes de una migración, fotos sin créditos).
// Se normaliza aquí para que ninguna vista tenga que defenderse campo a campo.
function normalizarEspecie(especie: Especie): Especie {
  return {
    ...especie,
    imagenes_urls: especie.imagenes_urls ?? [],
    fotos_keys: especie.fotos_keys ?? [],
    fotos_creditos: especie.fotos_creditos ?? {},
    atributos_especificos: especie.atributos_especificos ?? {},
    fuentes: especie.fuentes ?? [],
  };
}

export async function listarEspecies(
  filtros: FiltrosEspecies = {},
  signal?: AbortSignal,
): Promise<ListaEspecies> {
  const respuesta = await pedir<RespuestaLista<Especie>>(
    `/api/v1/especies${query({ ...filtros })}`,
    signal,
  );
  return {
    data: (respuesta.data ?? []).map(normalizarEspecie),
    paginacion: respuesta.pagination ?? {
      limit: filtros.limit ?? 24,
      offset: filtros.offset ?? 0,
      total: respuesta.data?.length ?? 0,
    },
  };
}

export async function obtenerEspecie(id: number, signal?: AbortSignal): Promise<Especie> {
  return normalizarEspecie(await pedir<Especie>(`/api/v1/especies/${id}`, signal));
}

export interface ListaAvistamientos {
  data: Avistamiento[];
  paginacion: Paginacion;
}

function normalizarAvistamiento(avistamiento: Avistamiento): Avistamiento {
  return {
    ...avistamiento,
    foto_url: avistamiento.foto_url ?? null,
    // Un backend anterior a los ADR #35 y #36 no los manda.
    autor_nombre: avistamiento.autor_nombre ?? null,
    foto_licencia: avistamiento.foto_licencia ?? null,
    grado_identificacion: avistamiento.grado_identificacion ?? 'sin_identificar',
    identificaciones_count: avistamiento.identificaciones_count ?? 0,
  };
}

export async function listarAvistamientos(
  filtros: FiltrosAvistamientos = {},
  signal?: AbortSignal,
): Promise<ListaAvistamientos> {
  const respuesta = await pedir<RespuestaLista<Avistamiento>>(
    `/api/v1/avistamientos${query({ ...filtros })}`,
    signal,
  );
  return {
    data: (respuesta.data ?? []).map(normalizarAvistamiento),
    paginacion: respuesta.pagination ?? {
      limit: filtros.limit ?? 12,
      offset: filtros.offset ?? 0,
      total: respuesta.data?.length ?? 0,
    },
  };
}

export async function obtenerAvistamiento(
  id: number,
  signal?: AbortSignal,
): Promise<Avistamiento> {
  return normalizarAvistamiento(
    await pedir<Avistamiento>(`/api/v1/avistamientos/${id}`, signal),
  );
}

export async function obtenerClima(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<Clima> {
  const clima = await pedir<Clima>(`/api/v1/clima${query({ lat, lng })}`, signal);
  return {
    ...clima,
    dias: (clima.dias ?? []).map((dia) => ({
      ...dia,
      veredicto: { ...dia.veredicto, motivos: dia.veredicto?.motivos ?? [] },
      bloques: dia.bloques ?? [],
    })),
    reglas: clima.reglas ?? [],
  };
}

export async function obtenerMareas(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<Mareas> {
  const mareas = await pedir<Mareas>(`/api/v1/mareas${query({ lat, lng })}`, signal);
  return { ...mareas, eventos: mareas.eventos ?? [] };
}
