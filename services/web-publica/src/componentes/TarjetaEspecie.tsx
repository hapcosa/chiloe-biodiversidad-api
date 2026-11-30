import { Link } from 'react-router-dom';
import type { Especie } from '../api/tipos';
import { useGuardados } from '../contexto/Guardados';
import { EtiquetaConservacion, EtiquetaEndemica, EtiquetaReino } from './Etiquetas';
import { FotoEspecie } from './FotoEspecie';
import { CorazonIcono, FlechaIcono } from './Iconos';

export function TarjetaEspecie({ especie, indice = 0 }: { especie: Especie; indice?: number }) {
  const { esGuardada, alternar } = useGuardados();
  const guardada = esGuardada(especie.id);

  return (
    <article
      className="tarjeta-especie"
      style={{ '--retraso': `${Math.min(indice, 10) * 45}ms` } as React.CSSProperties}
    >
      <Link
        to={`/especies/${especie.id}`}
        className="tarjeta-especie__media"
        aria-label={`Ver ficha de ${especie.nombre_comun || especie.nombre_cientifico}`}
      >
        <FotoEspecie especie={especie} />
        <div className="tarjeta-especie__insignias">
          <EtiquetaReino reino={especie.reino} compacta />
          {especie.endemica && <EtiquetaEndemica />}
        </div>
        <span className="tarjeta-especie__estado">
          <EtiquetaConservacion estado={especie.estado_conservacion} />
        </span>
      </Link>

      <button
        type="button"
        className={`boton-guardar ${guardada ? 'es-guardada' : ''}`}
        onClick={() => alternar(especie)}
        aria-pressed={guardada}
        aria-label={guardada ? 'Quitar de guardados' : 'Guardar especie'}
        title={guardada ? 'Quitar de guardados' : 'Guardar especie'}
      >
        <CorazonIcono relleno={guardada} />
      </button>

      <div className="tarjeta-especie__cuerpo">
        <p className="tarjeta-especie__cientifico">{especie.nombre_cientifico}</p>
        <h3>
          <Link to={`/especies/${especie.id}`}>
            {especie.nombre_comun || especie.nombre_cientifico}
          </Link>
        </h3>
        <div className="tarjeta-especie__pie">
          <span>{especie.genero_nombre ?? 'Chiloé'}</span>
          <Link to={`/especies/${especie.id}`} className="tarjeta-especie__enlace">
            Ver ficha <FlechaIcono />
          </Link>
        </div>
      </div>
    </article>
  );
}
