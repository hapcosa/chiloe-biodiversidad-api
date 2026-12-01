import { describe, expect, it } from 'vitest';
import {
  etiquetaDeEstado,
  fechaLocal,
  haceCuanto,
  hora,
  iconoDeEstado,
  lluvia,
  nombreDelDia,
  rangoHoras,
  redondearCoordenada,
  temperatura,
  viento,
} from './clima';

describe('iconoDeEstado', () => {
  it('usa la variante nocturna solo donde cambia el cielo', () => {
    expect(iconoDeEstado('despejado')).toBe('sol');
    expect(iconoDeEstado('despejado', true)).toBe('luna');
    expect(iconoDeEstado('parcial', true)).toBe('nubes-luna');
    expect(iconoDeEstado('lluvia', true)).toBe('lluvia');
  });

  it('cubre todos los estados del backend', () => {
    const estados = ['nublado', 'niebla', 'chubascos', 'aguanieve', 'nieve', 'tormenta'];
    expect(estados.map((estado) => iconoDeEstado(estado))).toEqual(estados.map((e) => (e === 'nublado' ? 'nubes' : e)));
  });

  it('cae en nubes para desconocido o un estado nuevo', () => {
    expect(iconoDeEstado('desconocido')).toBe('nubes');
    expect(iconoDeEstado('granizo')).toBe('nubes');
    expect(etiquetaDeEstado('granizo')).toBe('Sin dato');
    expect(etiquetaDeEstado('parcial')).toBe('Nubosidad parcial');
  });
});

describe('formato', () => {
  it('redondea la temperatura sin mostrar -0', () => {
    expect(temperatura(12.6)).toBe('13°');
    expect(temperatura(-0.3)).toBe('0°');
    expect(temperatura(-2.6)).toBe('-3°');
    expect(temperatura(null)).toBe('–');
  });

  it('formatea la lluvia con coma decimal', () => {
    expect(lluvia(2.4)).toBe('2,4 mm');
    expect(lluvia(12)).toBe('12 mm');
    expect(lluvia(0)).toBe('Sin lluvia');
    expect(lluvia(0.05)).toBe('Llovizna');
    expect(lluvia(undefined)).toBe('–');
  });

  it('tolera ráfagas nulas', () => {
    expect(viento(22.4)).toBe('22 km/h');
    expect(viento(null)).toBe('–');
  });

  it('muestra la hora de Chiloé', () => {
    // 09:12 UTC es 06:12 en horario de verano (UTC−3).
    expect(hora(new Date('2026-12-01T09:12:36Z'))).toBe('06:12');
    // 12:25 UTC es 08:25 en invierno (UTC−4).
    expect(hora('2026-06-21T12:25:07Z')).toBe('08:25');
    expect(hora(null)).toBe('–');
    expect(hora('nada')).toBe('–');
    expect(hora('2026-12-02T03:05:00Z')).toBe('00:05');
  });

  it('arma el rango de cada franja', () => {
    expect(rangoHoras('2026-12-01T09:00:00Z', '2026-12-01T15:00:00Z')).toBe('6–12 h');
    expect(rangoHoras('2026-12-01T21:00:00Z', '2026-12-02T03:00:00Z')).toBe('18–24 h');
    expect(rangoHoras('roto', '2026-12-02T03:00:00Z')).toBe('');
  });
});

describe('fechas', () => {
  it('usa el día civil de Chiloé, no el de UTC', () => {
    // 01:30 UTC del día 2 todavía es el día 1 en Chiloé.
    expect(fechaLocal(new Date('2026-12-02T01:30:00Z'))).toBe('2026-12-01');
  });

  it('nombra hoy y los días siguientes', () => {
    const ahora = new Date('2026-12-01T15:00:00Z');
    expect(nombreDelDia('2026-12-01', ahora)).toBe('Hoy, martes 1');
    expect(nombreDelDia('2026-12-02', ahora)).toBe('Miércoles 2');
    expect(nombreDelDia('roto', ahora)).toBe('roto');
  });

  it('dice hace cuánto se actualizó', () => {
    const ahora = new Date('2026-12-01T15:00:00Z');
    expect(haceCuanto('2026-12-01T14:59:40Z', ahora)).toBe('recién');
    expect(haceCuanto('2026-12-01T14:48:00Z', ahora)).toBe('hace 12 min');
    expect(haceCuanto('2026-12-01T12:10:00Z', ahora)).toBe('hace 2 h');
    expect(haceCuanto('2026-11-30T14:00:00Z', ahora)).toBe('hace 1 día');
    expect(haceCuanto('2026-11-28T14:00:00Z', ahora)).toBe('hace 3 días');
    expect(haceCuanto('roto', ahora)).toBe('');
  });
});

describe('redondearCoordenada', () => {
  it('deja dos decimales (~1 km)', () => {
    expect(redondearCoordenada(-42.482917)).toBe(-42.48);
    expect(redondearCoordenada(-73.765)).toBe(-73.76);
    expect(redondearCoordenada(-0.001)).toBe(0);
  });
});
