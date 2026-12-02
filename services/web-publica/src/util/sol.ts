// Amanecer y atardecer con la ecuación de salida del sol (aproximación de la
// NOAA, error de ~1 min en latitudes medias). Se calcula en el cliente para no
// depender de otra API ni mandar la ubicación a nadie más.

const RAD = Math.PI / 180;
const MS_DIA = 86_400_000;
const JD_UNIX = 2_440_587.5;
const J2000 = 2_451_545;
// Refracción atmosférica + radio del disco solar.
const ALTURA_HORIZONTE = -0.833;

export interface SolDelDia {
  amanecer: Date | null;
  atardecer: Date | null;
}

function aFecha(juliano: number): Date {
  return new Date((juliano - JD_UNIX) * MS_DIA);
}

/**
 * `fecha` es el día civil `YYYY-MM-DD` del lugar. Devuelve `null` en ambos
 * campos si ese día el sol no sale o no se pone (latitudes polares).
 */
export function solDelDia(fecha: string, lat: number, lng: number): SolDelDia {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  if (!anio || !mes || !dia) return { amanecer: null, atardecer: null };

  const n = Math.round((Date.UTC(anio, mes - 1, dia) - Date.UTC(2000, 0, 1)) / MS_DIA);
  const mediodiaMedio = n - lng / 360;
  const anomalia = (357.5291 + 0.98560028 * mediodiaMedio) % 360;
  const m = anomalia * RAD;
  const centro = 1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m);
  const longitudEcliptica = ((anomalia + centro + 180 + 102.9372) % 360) * RAD;
  const transito =
    J2000 + mediodiaMedio + 0.0053 * Math.sin(m) - 0.0069 * Math.sin(2 * longitudEcliptica);

  const declinacion = Math.asin(Math.sin(longitudEcliptica) * Math.sin(23.4397 * RAD));
  const phi = lat * RAD;
  const cosAngulo =
    (Math.sin(ALTURA_HORIZONTE * RAD) - Math.sin(phi) * Math.sin(declinacion)) /
    (Math.cos(phi) * Math.cos(declinacion));
  if (cosAngulo < -1 || cosAngulo > 1) return { amanecer: null, atardecer: null };

  const medioArco = Math.acos(cosAngulo) / (2 * Math.PI);
  return { amanecer: aFecha(transito - medioArco), atardecer: aFecha(transito + medioArco) };
}

export function esDeNoche(instante: Date, sol: SolDelDia): boolean {
  if (!sol.amanecer || !sol.atardecer) return false;
  return instante < sol.amanecer || instante > sol.atardecer;
}
