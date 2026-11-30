import type { CreditoFoto, Especie } from '../api/tipos';

// Mismo criterio que mobile/src/utils/creditos.ts: las únicas licencias que
// acepta el backend (ADR #28). iNaturalist usa la 4.0.
const LICENCIAS: Record<string, { nombre: string; url: string }> = {
  cc0: { nombre: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  'cc-by': { nombre: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  'cc-by-sa': {
    nombre: 'CC BY-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
};

// Una licencia desconocida se muestra tal cual y sin enlace: mejor que
// atribuirle una que nadie verificó.
export function licenciaDe(codigo: string): { nombre: string; url: string | null } {
  return LICENCIAS[codigo] ?? { nombre: codigo, url: null };
}

// `url_origen` viene de la base: solo se enlaza si es https, para que un valor
// como `javascript:` nunca llegue a un href.
export function enlaceSeguro(url: string | null | undefined): string | null {
  return url && url.startsWith('https://') ? url : null;
}

// Los créditos vienen indexados por key y la URL pública siempre termina en
// `/<key>`.
export function creditoDeUrl(
  url: string,
  creditos: Record<string, CreditoFoto> | undefined,
): CreditoFoto | undefined {
  return Object.entries(creditos ?? {}).find(([key]) => url.endsWith(`/${key}`))?.[1];
}

export interface FotoMostrada {
  url: string;
  alt: string;
  // Sin entrada en `fotos_creditos` la foto es propia o de origen no abierto
  // (ADR #28): no se le inventa autor ni licencia.
  credito: CreditoFoto | null;
}

// Solo fotos del catálogo. Sin foto, el componente cae en el degradado del
// reino: no hay imágenes de relleno sin atribución.
export function fotoDeEspecie(especie: Especie, indice = 0): FotoMostrada | null {
  const url = especie.imagenes_urls?.[indice] ?? especie.imagenes_urls?.[0];
  if (!url) return null;
  return {
    url,
    alt: `Fotografía de ${especie.nombre_comun || especie.nombre_cientifico}`,
    credito: creditoDeUrl(url, especie.fotos_creditos) ?? null,
  };
}
