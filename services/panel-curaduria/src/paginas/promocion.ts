import type { Avistamiento } from '../api/tipos';

// Las mismas reglas que aplica la API (ADR #37), para no ofrecer un botón que
// va a responder 422. La API decide igual: esto solo explica por qué no.
const LICENCIAS_DE_CATALOGO = new Set(['cc0', 'cc-by', 'cc-by-sa']);

export function motivoNoPromovible(avistamiento: Avistamiento): string | null {
  if (avistamiento.estado !== 'aprobado') return 'Solo encuentros aprobados.';
  if (!avistamiento.especie_id) return 'Sin especie identificada.';
  const licencia = avistamiento.foto_licencia;
  if (!licencia) return 'Sin licencia elegida: solo puede mostrarse en la app.';
  if (!LICENCIAS_DE_CATALOGO.has(licencia)) {
    return 'Su licencia no permite usarla en el catálogo.';
  }
  if (licencia !== 'cc0' && !avistamiento.autor_nombre?.trim()) {
    return 'Hay que citar al autor y su perfil no es público.';
  }
  return null;
}
