import type { Reino } from '../api/tipos';
import { conservacion as tonoDeConservacion, REINOS_INFO } from '../datos/reinos';
import { IconoReino } from './Iconos';

export function EtiquetaReino({ reino, compacta = false }: { reino: Reino; compacta?: boolean }) {
  const info = REINOS_INFO[reino];
  return (
    <span
      className={`etiqueta-reino ${compacta ? 'etiqueta-reino--compacta' : ''}`}
      style={{ '--reino-color': info.color } as React.CSSProperties}
    >
      <IconoReino reino={reino} />
      {info.etiqueta}
    </span>
  );
}

export function EtiquetaConservacion({ estado }: { estado: string }) {
  const info = tonoDeConservacion(estado);
  return (
    <span className={`estado estado--${info.tono}`}>
      <span className="estado__punto" />
      {info.etiqueta}
    </span>
  );
}

export function EtiquetaEndemica() {
  return <span className="etiqueta-endemica">Endémica</span>;
}
