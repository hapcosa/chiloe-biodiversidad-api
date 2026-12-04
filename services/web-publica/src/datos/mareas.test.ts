import { describe, expect, it } from 'vitest';
import type { EventoMarea } from '../api/tipos';
import { altura, distancia, estadoMarea, mareasDelDia } from './mareas';

// Valores inventados, con la forma de la respuesta de /api/v1/mareas.
const eventos: EventoMarea[] = [
  { instante: '2026-12-04T02:30:00Z', tipo: 'pleamar', altura_m: 5.9 }, // 3 dic, 23:30 en Chile
  { instante: '2026-12-04T08:45:00Z', tipo: 'bajamar', altura_m: 0.6 }, // 4 dic, 05:45
  { instante: '2026-12-04T15:00:00Z', tipo: 'pleamar', altura_m: 6.1 }, // 4 dic, 12:00
  { instante: '2026-12-04T21:10:00Z', tipo: 'bajamar', altura_m: 0.5 }, // 4 dic, 18:10
  { instante: '2026-12-05T03:20:00Z', tipo: 'pleamar', altura_m: 6.2 }, // 5 dic, 00:20
];

describe('estadoMarea', () => {
  it('sube después de una bajamar y avisa la próxima', () => {
    const estado = estadoMarea(eventos, new Date('2026-12-04T10:00:00Z'));
    expect(estado.tendencia).toBe('subiendo');
    expect(estado.proxima?.tipo).toBe('pleamar');
    expect(estado.proxima?.altura_m).toBe(6.1);
  });

  it('baja después de una pleamar', () => {
    expect(estadoMarea(eventos, new Date('2026-12-04T03:00:00Z')).tendencia).toBe('bajando');
  });

  it('sin marea anterior no inventa la tendencia', () => {
    const estado = estadoMarea(eventos, new Date('2026-12-04T01:00:00Z'));
    expect(estado.tendencia).toBeNull();
    expect(estado.proxima?.instante).toBe('2026-12-04T02:30:00Z');
  });

  it('después de la última no hay próxima', () => {
    expect(estadoMarea(eventos, new Date('2026-12-06T00:00:00Z')).proxima).toBeNull();
  });
});

describe('mareasDelDia', () => {
  it('agrupa por día de Chile, no de UTC', () => {
    expect(mareasDelDia(eventos, '2026-12-03').map((e) => e.altura_m)).toEqual([5.9]);
    expect(mareasDelDia(eventos, '2026-12-04')).toHaveLength(3);
    expect(mareasDelDia(eventos, '2026-12-05').map((e) => e.altura_m)).toEqual([6.2]);
  });
});

describe('formato', () => {
  it('escribe la altura con un decimal y coma', () => {
    expect(altura(6.1)).toBe('6,1 m');
    expect(altura(0.45)).toMatch(/^0,[45] m$/);
    expect(altura(-0.2)).toBe('-0,2 m');
    expect(altura(null)).toBe('–');
  });

  it('solo menciona la distancia desde un kilómetro', () => {
    expect(distancia(0.4)).toBe('');
    expect(distancia(12.6)).toBe('a 13 km');
  });
});
