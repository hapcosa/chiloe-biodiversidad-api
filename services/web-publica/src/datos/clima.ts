import type { FranjaClima, NivelVeredicto } from '../api/tipos';

// Si la persona no comparte su ubicación, el clima es el de Castro: está al
// centro de la isla y es donde parte la mayoría de las salidas.
export const CASTRO = { lat: -42.48, lng: -73.76 } as const;
export const ZONA_HORARIA = 'America/Santiago';

// El backend lleva la coordenada a celdas de 0,05° antes de consultar a MET
// Norway, pero el gateway guarda la URL en su registro de accesos: lo que sale
// del navegador ya va redondeado a 0,01° (~1 km).
export function redondearCoordenada(valor: number): number {
  return Math.round(valor * 100) / 100 || 0;
}

export type TipoIconoClima =
  | 'sol'
  | 'luna'
  | 'nubes-sol'
  | 'nubes-luna'
  | 'nubes'
  | 'niebla'
  | 'chubascos'
  | 'lluvia'
  | 'aguanieve'
  | 'nieve'
  | 'tormenta';

const ESTADOS: Record<string, { etiqueta: string; dia: TipoIconoClima; noche: TipoIconoClima }> = {
  despejado: { etiqueta: 'Despejado', dia: 'sol', noche: 'luna' },
  parcial: { etiqueta: 'Nubosidad parcial', dia: 'nubes-sol', noche: 'nubes-luna' },
  nublado: { etiqueta: 'Nublado', dia: 'nubes', noche: 'nubes' },
  niebla: { etiqueta: 'Niebla', dia: 'niebla', noche: 'niebla' },
  chubascos: { etiqueta: 'Chubascos', dia: 'chubascos', noche: 'chubascos' },
  lluvia: { etiqueta: 'Lluvia', dia: 'lluvia', noche: 'lluvia' },
  aguanieve: { etiqueta: 'Aguanieve', dia: 'aguanieve', noche: 'aguanieve' },
  nieve: { etiqueta: 'Nieve', dia: 'nieve', noche: 'nieve' },
  tormenta: { etiqueta: 'Tormenta', dia: 'tormenta', noche: 'tormenta' },
};

// `desconocido` y cualquier estado nuevo del backend caen aquí: nubes es el
// icono que menos promete.
const SIN_DATO = { etiqueta: 'Sin dato', dia: 'nubes', noche: 'nubes' } as const;

export function iconoDeEstado(estado: string, deNoche = false): TipoIconoClima {
  const info = ESTADOS[estado] ?? SIN_DATO;
  return deNoche ? info.noche : info.dia;
}

export function etiquetaDeEstado(estado: string): string {
  return (ESTADOS[estado] ?? SIN_DATO).etiqueta;
}

export const FRANJAS: Record<FranjaClima, string> = {
  manana: 'Mañana',
  tarde: 'Tarde',
  noche: 'Noche',
};

export const NIVELES: Record<NivelVeredicto, string> = {
  verde: 'Verde',
  amarillo: 'Amarillo',
  rojo: 'Rojo',
};

const numero = (valor: number, decimales: number) =>
  valor.toLocaleString('es-CL', { maximumFractionDigits: decimales });

export function temperatura(celsius: number | null | undefined): string {
  if (celsius === null || celsius === undefined || !Number.isFinite(celsius)) return '–';
  // Evita el "-0°" de redondear -0,3.
  const redondeada = Math.round(celsius) || 0;
  return `${redondeada}°`;
}

export function lluvia(mm: number | null | undefined): string {
  if (mm === null || mm === undefined || !Number.isFinite(mm)) return '–';
  if (mm === 0) return 'Sin lluvia';
  if (mm < 0.1) return 'Llovizna';
  return `${numero(mm, 1)} mm`;
}

export function viento(kmh: number | null | undefined): string {
  if (kmh === null || kmh === undefined || !Number.isFinite(kmh)) return '–';
  return `${numero(Math.round(kmh), 0)} km/h`;
}

export function hora(instante: Date | string | null | undefined): string {
  if (!instante) return '–';
  const fecha = typeof instante === 'string' ? new Date(instante) : instante;
  if (Number.isNaN(fecha.getTime())) return '–';
  return fecha.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    // Con hour12: false algunos motores escriben la medianoche como "24:00".
    hourCycle: 'h23',
    timeZone: ZONA_HORARIA,
  });
}

function horaEntera(instante: string): number | null {
  const fecha = new Date(instante);
  if (Number.isNaN(fecha.getTime())) return null;
  return Number(
    fecha.toLocaleTimeString('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: ZONA_HORARIA }),
  );
}

/** "6–12 h"; la franja de la noche termina a medianoche y se lee "18–24 h". */
export function rangoHoras(desde: string, hasta: string): string {
  const inicio = horaEntera(desde);
  let fin = horaEntera(hasta);
  if (inicio === null || fin === null) return '';
  if (fin === 0) fin = 24;
  return `${inicio}–${fin} h`;
}

/** Fecha civil `YYYY-MM-DD` en Chiloé del instante dado. */
export function fechaLocal(instante: Date): string {
  // en-CA formatea como YYYY-MM-DD.
  return instante.toLocaleDateString('en-CA', { timeZone: ZONA_HORARIA });
}

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** "Hoy, martes 1" para hoy; "Miércoles 2" para el resto. */
export function nombreDelDia(fecha: string, ahora: Date): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  if (!anio || !mes || !dia) return fecha;
  const semana = DIAS_SEMANA[new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay()] ?? '';
  if (fecha === fechaLocal(ahora)) return `Hoy, ${semana} ${dia}`;
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)} ${dia}`;
}

export function haceCuanto(iso: string, ahora: Date): string {
  const instante = new Date(iso).getTime();
  if (Number.isNaN(instante)) return '';
  const minutos = Math.floor((ahora.getTime() - instante) / 60_000);
  if (minutos < 1) return 'recién';
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
}
