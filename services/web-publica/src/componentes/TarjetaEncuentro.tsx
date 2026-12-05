import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Avistamiento } from '../api/tipos';
import { creditoDeEncuentro } from '../datos/fotos';
import { GRADOS, REINOS_INFO } from '../datos/reinos';
import { fechaCorta, recortar } from '../util/formato';
import { CreditoFoto } from './CreditoFoto';
import { EtiquetaReino } from './Etiquetas';
import { CamaraIcono, FlechaIcono, PinIcono } from './Iconos';

export function TarjetaEncuentro({
  encuentro,
  nombreEspecie,
}: {
  encuentro: Avistamiento;
  nombreEspecie?: string;
}) {
  const [fallo, setFallo] = useState(false);
  const titulo =
    nombreEspecie ?? encuentro.nombre_sugerido ?? 'Encuentro por identificar';
  const foto = encuentro.foto_url && !fallo ? encuentro.foto_url : null;
  const info = REINOS_INFO[encuentro.reino];
  const fecha = encuentro.observado_en ?? encuentro.created_at;

  return (
    <article className="tarjeta-encuentro">
      <Link
        to={`/encuentros/${encuentro.id}`}
        className="tarjeta-encuentro__media"
        aria-label={`Ver encuentro: ${titulo}`}
      >
        {foto ? (
          <img
            src={foto}
            alt={`Encuentro de ${titulo}`}
            loading="lazy"
            decoding="async"
            onError={() => setFallo(true)}
          />
        ) : (
          <div
            className="tarjeta-encuentro__sin-foto"
            style={{ '--reino-color': info.color } as React.CSSProperties}
          >
            <CamaraIcono />
            <span>Sin fotografía pública</span>
          </div>
        )}

        <div className="tarjeta-encuentro__chips">
          <EtiquetaReino reino={encuentro.reino} compacta />
          <span className={`grado grado--${encuentro.grado_identificacion}`}>
            {GRADOS[encuentro.grado_identificacion]}
          </span>
        </div>
      </Link>

      <div className="tarjeta-encuentro__cuerpo">
        <div className="tarjeta-encuentro__meta">
          <span>
            <PinIcono /> {encuentro.ubicacion_difuminada ? 'Zona aproximada' : 'Chiloé'}
          </span>
          {fecha && <span>{fechaCorta(fecha)}</span>}
        </div>

        <h3>
          <Link to={`/encuentros/${encuentro.id}`}>{titulo}</Link>
        </h3>

        {encuentro.descripcion && <p>{recortar(encuentro.descripcion, 120)}</p>}

        {foto && (
          <CreditoFoto credito={creditoDeEncuentro(encuentro)} className="tarjeta-encuentro__credito" />
        )}

        <Link to={`/encuentros/${encuentro.id}`} className="tarjeta-encuentro__enlace">
          Ver encuentro <FlechaIcono />
        </Link>
      </div>
    </article>
  );
}
