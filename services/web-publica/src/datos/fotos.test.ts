import { describe, expect, it } from 'vitest';
import type { Especie } from '../api/tipos';
import { creditoDeEncuentro, creditoDeUrl, enlaceSeguro, fotoDeEspecie, licenciaDe } from './fotos';

function especie(parcial: Partial<Especie>): Especie {
  return {
    id: 1,
    reino: 'plantae',
    genero_id: 1,
    nombre_cientifico: 'Chusquea quila',
    nombre_comun: 'Quila',
    autor_cientifico: '',
    descripcion: '',
    habitat: '',
    distribucion_chiloe: '',
    endemica: false,
    estado_conservacion: '',
    fuentes: [],
    geo_lat: null,
    geo_lng: null,
    atributos_especificos: {},
    foto_portada_key: null,
    fotos_keys: [],
    fotos_creditos: {},
    imagenes_urls: [],
    estado: 'publicada',
    fecha_publicacion: null,
    created_at: null,
    updated_at: null,
    ...parcial,
  };
}

describe('licenciaDe', () => {
  it('traduce las licencias que acepta el backend con su enlace', () => {
    expect(licenciaDe('cc-by')).toEqual({
      nombre: 'CC BY 4.0',
      url: 'https://creativecommons.org/licenses/by/4.0/',
    });
    expect(licenciaDe('cc0').nombre).toBe('CC0 1.0');
    expect(licenciaDe('cc-by-sa').nombre).toBe('CC BY-SA 4.0');
  });

  it('muestra una licencia desconocida tal cual y sin enlace', () => {
    expect(licenciaDe('gpl-3.0')).toEqual({ nombre: 'gpl-3.0', url: null });
  });
});

describe('enlaceSeguro', () => {
  it('solo deja pasar https', () => {
    expect(enlaceSeguro('https://www.inaturalist.org/photos/1')).toBe(
      'https://www.inaturalist.org/photos/1',
    );
    expect(enlaceSeguro('javascript:alert(1)')).toBeNull();
    expect(enlaceSeguro('http://ejemplo.cl')).toBeNull();
    expect(enlaceSeguro(undefined)).toBeNull();
  });
});

describe('creditoDeUrl', () => {
  it('encuentra el crédito por la key al final de la URL pública', () => {
    const creditos = { 'especies/1/a.jpg': { autor: 'Aira', licencia: 'cc-by' } };
    expect(creditoDeUrl('https://s3.cl/bucket/especies/1/a.jpg', creditos)?.autor).toBe('Aira');
  });

  it('no confunde una key que solo es sufijo de otro nombre', () => {
    const creditos = { 'a.jpg': { autor: 'Aira' } };
    expect(creditoDeUrl('https://s3.cl/bucket/especies/1/la.jpg', creditos)).toBeUndefined();
  });
});

describe('fotoDeEspecie', () => {
  it('sin fotos del catálogo devuelve null: no hay imágenes de relleno', () => {
    expect(fotoDeEspecie(especie({}))).toBeNull();
  });

  it('devuelve la foto pedida con su crédito', () => {
    const foto = fotoDeEspecie(
      especie({
        imagenes_urls: ['https://s3.cl/b/1.jpg', 'https://s3.cl/b/2.jpg'],
        fotos_creditos: { '2.jpg': { autor: 'Aira', licencia: 'cc-by-sa' } },
      }),
      1,
    );
    expect(foto?.url).toBe('https://s3.cl/b/2.jpg');
    expect(foto?.credito?.autor).toBe('Aira');
  });

  it('una foto sin entrada de créditos no recibe autor ni licencia inventados', () => {
    const foto = fotoDeEspecie(especie({ imagenes_urls: ['https://s3.cl/b/propia.jpg'] }));
    expect(foto?.credito).toBeNull();
  });

  it('un índice fuera de rango cae en la primera foto', () => {
    const foto = fotoDeEspecie(especie({ imagenes_urls: ['https://s3.cl/b/1.jpg'] }), 5);
    expect(foto?.url).toBe('https://s3.cl/b/1.jpg');
  });
});

describe('creditoDeEncuentro', () => {
  it('cita el nombre público y la licencia elegida', () => {
    expect(creditoDeEncuentro({ autor_nombre: 'Ana Pérez', foto_licencia: 'cc-by-sa' })).toEqual({
      autor: 'Ana Pérez',
      licencia: 'cc-by-sa',
    });
  });

  it('sin perfil público no inventa un nombre (ADR #36)', () => {
    expect(creditoDeEncuentro({ autor_nombre: null, foto_licencia: 'cc0' }).autor).toBe(
      'Persona de la comunidad',
    );
    expect(creditoDeEncuentro({ autor_nombre: '  ', foto_licencia: 'cc0' }).autor).toBe(
      'Persona de la comunidad',
    );
  });

  it('sin licencia elegida la trata como reservada (ADR #35)', () => {
    expect(creditoDeEncuentro({ autor_nombre: 'Ana', foto_licencia: null }).licencia).toBe(
      'todos-los-derechos-reservados',
    );
  });

  it('nombra las licencias de encuentros y enlaza solo las CC', () => {
    expect(licenciaDe('cc-by-nc')).toEqual({
      nombre: 'CC BY-NC 4.0',
      url: 'https://creativecommons.org/licenses/by-nc/4.0/',
    });
    expect(licenciaDe('todos-los-derechos-reservados')).toEqual({
      nombre: 'Todos los derechos reservados',
      url: null,
    });
  });
});
