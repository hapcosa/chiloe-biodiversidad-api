import type { EventoMarea, TipoMarea } from '../api/tipos';
import { fechaLocal } from './clima';

export const TIPOS_MAREA: Record<TipoMarea, string> = {
  pleamar: 'Pleamar',
  bajamar: 'Bajamar',
};

export interface EstadoMarea {
  /** null si todavía no hay una marea anterior a "ahora" con qué comparar. */
  tendencia: 'subiendo' | 'bajando' | null;
  proxima: EventoMarea | null;
}

/** Después de una bajamar la marea sube hasta la pleamar siguiente, y al revés. */
export function estadoMarea(eventos: EventoMarea[], ahora: Date): EstadoMarea {
  const momento = ahora.getTime();
  let anterior: EventoMarea | null = null;
  let proxima: EventoMarea | null = null;
  for (const evento of eventos) {
    if (new Date(evento.instante).getTime() <= momento) anterior = evento;
    else {
      proxima = evento;
      break;
    }
  }
  const tendencia = anterior ? (anterior.tipo === 'bajamar' ? 'subiendo' : 'bajando') : null;
  return { tendencia, proxima };
}

/** Mareas del día civil `YYYY-MM-DD` de Chiloé. */
export function mareasDelDia(eventos: EventoMarea[], fecha: string): EventoMarea[] {
  return eventos.filter((evento) => fechaLocal(new Date(evento.instante)) === fecha);
}

export function altura(metros: number | null | undefined): string {
  if (metros === null || metros === undefined || !Number.isFinite(metros)) return '–';
  return `${metros.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`;
}

/** "a 1,5 km" del puerto; menos de un kilómetro no vale la pena decirlo. */
export function distancia(km: number): string {
  if (!Number.isFinite(km) || km < 1) return '';
  return `a ${Math.round(km).toLocaleString('es-CL')} km`;
}
