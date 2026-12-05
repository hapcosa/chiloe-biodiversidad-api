import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { obtenerAvistamiento, obtenerEspecie } from '../api/cliente';
import type { Avistamiento, Especie } from '../api/tipos';
import { Cabecera } from '../componentes/Cabecera';
import { CreditoFoto } from '../componentes/CreditoFoto';
import { Cargando, Vacio } from '../componentes/Estados';
import { EtiquetaReino } from '../componentes/Etiquetas';
import {
  CalendarioIcono,
  CamaraIcono,
  FlechaIcono,
  PinIcono,
  PersonasIcono,
} from '../componentes/Iconos';
import { Pie } from '../componentes/Pie';
import { creditoDeEncuentro } from '../datos/fotos';
import { GRADOS, REINOS_INFO } from '../datos/reinos';
import { fechaLarga } from '../util/formato';

export function FichaEncuentro() {
  const { id } = useParams();
  const numeroId = Number(id);
  const [encuentro, setEncuentro] = useState<Avistamiento | null>(null);
  const [especie, setEspecie] = useState<Especie | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [falloFoto, setFalloFoto] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!Number.isFinite(numeroId)) {
      setError('Ese encuentro no existe.');
      setCargando(false);
      return;
    }

    const control = new AbortController();
    setCargando(true);
    setError(null);
    setFalloFoto(false);

    obtenerAvistamiento(numeroId, control.signal)
      .then(async (datos) => {
        setEncuentro(datos);
        if (datos.especie_id) {
          try {
            setEspecie(await obtenerEspecie(datos.especie_id, control.signal));
          } catch {
            // La especie puede haberse despublicado: el encuentro sigue en pie.
          }
        }
      })
      .catch((fallo: unknown) => {
        if (control.signal.aborted) return;
        setError(
          fallo instanceof Error
            ? fallo.message
            : 'No pudimos abrir este encuentro. Puede que ya no esté público.',
        );
      })
      .finally(() => {
        if (!control.signal.aborted) setCargando(false);
      });

    return () => control.abort();
  }, [numeroId]);

  if (cargando) {
    return (
      <>
        <Cabecera />
        <main className="pagina-ficha-encuentro">
          <div className="contenedor">
            <Cargando texto="Abriendo el encuentro…" />
          </div>
        </main>
        <Pie />
      </>
    );
  }

  if (error || !encuentro) {
    return (
      <>
        <Cabecera />
        <main className="pagina-ficha-encuentro">
          <div className="contenedor">
            <Vacio
              titulo="No encontramos este encuentro"
              texto={error ?? 'Puede que sea privado o que su autor lo haya retirado.'}
              accion={
                <Link to="/encuentros" className="btn btn--oscuro">
                  Volver a encuentros
                </Link>
              }
            />
          </div>
        </main>
        <Pie />
      </>
    );
  }

  const info = REINOS_INFO[encuentro.reino];
  const titulo = especie?.nombre_comun ?? encuentro.nombre_sugerido ?? 'Encuentro por identificar';
  const fecha = encuentro.observado_en ?? encuentro.created_at;

  return (
    <>
      <Cabecera />
      <main className="pagina-ficha-encuentro">
        <div className="contenedor">
          <nav className="migas" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <Link to="/encuentros">Encuentros</Link>
            <span>/</span>
            <span>{titulo}</span>
          </nav>

          <div className="encuentro">
            <div className="encuentro__media">
              {encuentro.foto_url && !falloFoto ? (
                <>
                  <img
                    src={encuentro.foto_url}
                    alt={`Encuentro de ${titulo}`}
                    onError={() => setFalloFoto(true)}
                  />
                  <CreditoFoto
                    credito={creditoDeEncuentro(encuentro)}
                    className="ficha__credito encuentro__credito"
                  />
                </>
              ) : (
                <div
                  className="encuentro__sin-foto"
                  style={{ '--reino-color': info.color } as React.CSSProperties}
                >
                  <CamaraIcono />
                  <p>La fotografía de este encuentro no está disponible públicamente.</p>
                </div>
              )}
            </div>

            <div className="encuentro__cuerpo">
              <div className="ficha__etiquetas">
                <EtiquetaReino reino={encuentro.reino} />
                <span className={`grado grado--${encuentro.grado_identificacion}`}>
                  {GRADOS[encuentro.grado_identificacion]}
                </span>
              </div>

              <p className="ficha__cientifico">
                {especie?.nombre_cientifico ?? 'Identificación comunitaria'}
              </p>
              <h1>{titulo}</h1>

              {encuentro.descripcion && (
                <p className="ficha__descripcion">{encuentro.descripcion}</p>
              )}

              <dl className="ficha__datos">
                {fecha && (
                  <div>
                    <dt>Observado</dt>
                    <dd>{fechaLarga(fecha)}</dd>
                  </div>
                )}
                <div>
                  <dt>Lugar</dt>
                  <dd>
                    {encuentro.ubicacion_difuminada
                      ? 'Zona aproximada, para proteger el sitio'
                      : 'Archipiélago de Chiloé'}
                  </dd>
                </div>
                <div>
                  <dt>Identificaciones</dt>
                  <dd>{encuentro.identificaciones_count}</dd>
                </div>
              </dl>

              <div className="encuentro__notas">
                <p>
                  <PersonasIcono />
                  {encuentro.grado_identificacion === 'investigacion'
                    ? 'La comunidad y la curaduría coinciden en esta identificación.'
                    : encuentro.grado_identificacion === 'en_discusion'
                      ? 'Hay varias propuestas de identificación y aún se está discutiendo.'
                      : 'Todavía no hay consenso sobre qué especie es.'}
                </p>
                <p>
                  <PinIcono />
                  {encuentro.ubicacion_difuminada
                    ? 'La ubicación exacta se difumina en las fichas públicas.'
                    : 'El autor decidió compartir la ubicación del encuentro.'}
                </p>
                <p>
                  <CalendarioIcono />
                  Compartido desde la app móvil de Chiloé Silvestre.
                </p>
              </div>

              {especie ? (
                <Link to={`/especies/${especie.id}`} className="btn btn--oscuro">
                  Ver ficha de {especie.nombre_comun} <FlechaIcono />
                </Link>
              ) : (
                <Link to="/especies" className="btn btn--contorno-oscuro">
                  Buscar la especie en el catálogo <FlechaIcono />
                </Link>
              )}
            </div>
          </div>

          <div className="ficha__volver">
            <Link to="/encuentros" className="enlace-texto">
              Todos los encuentros <FlechaIcono />
            </Link>
          </div>
        </div>
      </main>
      <Pie />
    </>
  );
}
