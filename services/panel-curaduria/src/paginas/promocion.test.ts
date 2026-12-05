import { describe, expect, it } from 'vitest';
import type { Avistamiento } from '../api/tipos';
import { motivoNoPromovible } from './promocion';

function encuentro(parcial: Partial<Avistamiento>): Avistamiento {
  return {
    id: 40,
    especie_id: 12,
    reino: 'fungi',
    nombre_sugerido: null,
    descripcion: null,
    foto_key: 'avistamientos/40.jpg',
    geo_lat: -42.5,
    geo_lng: -73.8,
    observado_en: null,
    creado_por: 3,
    estado: 'aprobado',
    motivo_rechazo: null,
    created_at: null,
    foto_licencia: 'cc-by',
    autor_nombre: 'Ana',
    ...parcial,
  };
}

describe('motivoNoPromovible', () => {
  it('permite un encuentro aprobado, identificado, con licencia abierta y autor', () => {
    expect(motivoNoPromovible(encuentro({}))).toBeNull();
    expect(motivoNoPromovible(encuentro({ foto_licencia: 'cc0', autor_nombre: null }))).toBeNull();
  });

  it('explica por qué no', () => {
    expect(motivoNoPromovible(encuentro({ estado: 'pendiente' }))).toMatch(/aprobados/);
    expect(motivoNoPromovible(encuentro({ especie_id: null }))).toMatch(/especie/);
    expect(motivoNoPromovible(encuentro({ foto_licencia: null }))).toMatch(/Sin licencia/);
    expect(motivoNoPromovible(encuentro({ foto_licencia: 'cc-by-nc' }))).toMatch(/catálogo/);
    expect(
      motivoNoPromovible(encuentro({ foto_licencia: 'todos-los-derechos-reservados' })),
    ).toMatch(/catálogo/);
    expect(motivoNoPromovible(encuentro({ autor_nombre: null }))).toMatch(/perfil no es público/);
  });
});
