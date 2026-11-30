const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function fechaLarga(iso: string | null | undefined): string {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return `${fecha.getDate()} de ${MESES[fecha.getMonth()]} de ${fecha.getFullYear()}`;
}

export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function plural(cantidad: number, singular: string, pluralTexto: string): string {
  return `${cantidad.toLocaleString('es-CL')} ${cantidad === 1 ? singular : pluralTexto}`;
}

export function recortar(texto: string, maximo: number): string {
  if (!texto || texto.length <= maximo) return texto;
  return `${texto.slice(0, maximo).trimEnd()}…`;
}
