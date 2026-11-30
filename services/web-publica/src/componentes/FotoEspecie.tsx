import { useState } from 'react';
import type { Especie } from '../api/tipos';
import { fotoDeEspecie } from '../datos/fotos';
import { REINOS_INFO } from '../datos/reinos';
import { IconoReino } from './Iconos';

interface Props {
  especie: Especie;
  className?: string;
  eager?: boolean;
  indice?: number;
}

// La foto puede venir del catálogo (MinIO) o ser una referencia local. Si la
// URL falla, la tarjeta no se rompe: cae en un degradado con el reino.
export function FotoEspecie({ especie, className = '', eager = false, indice = 0 }: Props) {
  const [fallo, setFallo] = useState(false);
  const foto = fotoDeEspecie(especie, indice);
  const info = REINOS_INFO[especie.reino];

  if (!foto || fallo) {
    return (
      <div
        className={`foto-fallback ${className}`}
        style={{ '--reino-color': info.color } as React.CSSProperties}
        role="img"
        aria-label={`Ilustración de referencia para ${especie.nombre_comun || especie.nombre_cientifico}`}
      >
        <IconoReino reino={especie.reino} />
        <span>{info.etiqueta}</span>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={foto.url}
      alt={foto.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFallo(true)}
    />
  );
}
