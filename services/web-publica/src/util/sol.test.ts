import { describe, expect, it } from 'vitest';
import { esDeNoche, solDelDia } from './sol';

const CASTRO = { lat: -42.48, lng: -73.76 };

function minutosDeDiferencia(a: Date | null, esperado: string): number {
  if (!a) throw new Error('sin valor');
  return Math.abs(a.getTime() - new Date(esperado).getTime()) / 60_000;
}

describe('solDelDia', () => {
  // Referencias calculadas con el algoritmo completo de la hoja de cálculo de
  // la NOAA (siglo juliano + ecuación del tiempo), distinto del de sol.ts.
  it('calcula el amanecer y el atardecer de Castro en diciembre', () => {
    const sol = solDelDia('2026-12-01', CASTRO.lat, CASTRO.lng);
    expect(minutosDeDiferencia(sol.amanecer, '2026-12-01T09:12:36Z')).toBeLessThan(2);
    expect(minutosDeDiferencia(sol.atardecer, '2026-12-02T00:15:41Z')).toBeLessThan(2);
  });

  it('calcula el amanecer y el atardecer de Castro en junio', () => {
    const sol = solDelDia('2026-06-21', CASTRO.lat, CASTRO.lng);
    expect(minutosDeDiferencia(sol.amanecer, '2026-06-21T12:25:07Z')).toBeLessThan(2);
    expect(minutosDeDiferencia(sol.atardecer, '2026-06-21T21:28:41Z')).toBeLessThan(2);
  });

  it('devuelve null cuando el sol no se pone', () => {
    expect(solDelDia('2026-06-21', 80, 15)).toEqual({ amanecer: null, atardecer: null });
  });

  it('tolera una fecha mal formada', () => {
    expect(solDelDia('mañana', CASTRO.lat, CASTRO.lng)).toEqual({ amanecer: null, atardecer: null });
  });
});

describe('esDeNoche', () => {
  const sol = solDelDia('2026-12-01', CASTRO.lat, CASTRO.lng);

  it('distingue día y noche', () => {
    expect(esDeNoche(new Date('2026-12-01T16:00:00Z'), sol)).toBe(false);
    expect(esDeNoche(new Date('2026-12-01T06:00:00Z'), sol)).toBe(true);
    expect(esDeNoche(new Date('2026-12-02T02:00:00Z'), sol)).toBe(true);
  });

  it('asume día si no hay datos', () => {
    expect(esDeNoche(new Date(), { amanecer: null, atardecer: null })).toBe(false);
  });
});
