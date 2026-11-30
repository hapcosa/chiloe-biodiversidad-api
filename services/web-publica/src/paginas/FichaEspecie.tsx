import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { listarEspecies, obtenerEspecie } from '../api/cliente';
import type { Especie } from '../api/tipos';
import { Cabecera } from '../componentes/Cabecera';
import { CreditoFoto } from '../componentes/CreditoFoto';
import { Cargando, Vacio } from '../componentes/Estados';
import { EtiquetaConservacion, EtiquetaEndemica, EtiquetaReino } from '../componentes/Etiquetas';
import { FotoEspecie } from '../componentes/FotoEspecie';
import {
  CalendarioIcono,
  EnlaceExternoIcono,
  FlechaIcono,
  PinIcono,
} from '../componentes/Iconos';
import { Pie } from '../componentes/Pie';
import { TarjetaEspecie } from '../componentes/TarjetaEspecie';
import { atributosDe } from '../datos/atributos';
import { fotoDeEspecie } from '../datos/fotos';
import { REINOS_INFO } from '../datos/reinos';
import { useGuardados } from '../contexto/Guardados';
import { fechaLarga } from '../util/formato';

export function FichaEspecie() {
  const { id } = useParams();
  const navegar = useNavigate();
  const numeroId = Number(id);
  const { esGuardada, alternar } = useGuardados();

  const [especie, setEspecie] = useState<Especie | null>(null);
  const [relacionadas, setRelacionadas] = useState<Especie[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fotoActiva, setFotoActiva] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!Number.isFinite(numeroId)) {
      setError('Esa ficha no existe.');
      setCargando(false);
      return;
    }

    const control = new AbortController();
    setCargando(true);
    setError(null);
    setEspecie(null);
    setFotoActiva(0);

    obtenerEspecie(numeroId, control.signal)
      .then((datos) => {
        setEspecie(datos);
        return listarEspecies(
          {
            reino: datos.reino,
            limit: 5,
            orderby: 'nombre_comun',
            orderdir: 'asc',
          },
          control.signal,
        );
      })
      .then((respuesta) => {
        if (respuesta) {
          setRelacionadas(respuesta.data.filter((otra) => otra.id !== numeroId).slice(0, 4));
        }
      })
      .catch((fallo: unknown) => {
        if (control.signal.aborted) return;
        setError(
          fallo instanceof Error
            ? fallo.message
            : 'No pudimos abrir esta ficha. Intenta de nuevo.',
        );
      })
      .finally(() => {
        if (!control.signal.aborted) setCargando(false);
      });

    return () => control.abort();
  }, [numeroId]);

  const compartir = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: especie ? `${especie.nombre_comun} · Chiloé Silvestre` : 'Chiloé Silvestre',
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      setAviso('Enlace copiado');
      window.setTimeout(() => setAviso(null), 2200);
    } catch {
      // Cancelar el menú de compartir no es un error que haya que mostrar.
    }
  };

  if (cargando) {
    return (
      <>
        <Cabecera />
        <main className="pagina-ficha">
          <div className="contenedor">
            <Cargando texto="Abriendo la ficha…" />
          </div>
        </main>
        <Pie />
      </>
    );
  }

  if (error || !especie) {
    return (
      <>
        <Cabecera />
        <main className="pagina-ficha">
          <div className="contenedor">
            <Vacio
              titulo="No encontramos esta ficha"
              texto={error ?? 'Puede que haya cambiado de dirección o que ya no esté publicada.'}
              accion={
                <Link to="/especies" className="btn btn--oscuro">
                  Volver al catálogo
                </Link>
              }
            />
          </div>
        </main>
        <Pie />
      </>
    );
  }

  const info = REINOS_INFO[especie.reino];
  const foto = fotoDeEspecie(especie, fotoActiva);
  const atributos = atributosDe(especie.atributos_especificos);
  const guardada = esGuardada(especie.id);
  const fuentes = (especie.fuentes ?? []).filter(
    (fuente): fuente is string => typeof fuente === 'string' && fuente.length > 0,
  );

  return (
    <>
      <Cabecera />
      <main className="pagina-ficha">
        <div className="contenedor">
          <nav className="migas" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <Link to="/especies">Especies</Link>
            <span>/</span>
            <span>{especie.nombre_comun || especie.nombre_cientifico}</span>
          </nav>

          <div className="ficha">
            <div className="ficha__media">
              <div className="ficha__foto">
                <FotoEspecie especie={especie} indice={fotoActiva} eager />
              </div>

              {especie.imagenes_urls.length > 1 && (
                <div className="ficha__miniaturas" aria-label="Galería de fotos">
                  {especie.imagenes_urls.map((url, indice) => (
                    <button
                      key={url}
                      type="button"
                      className={indice === fotoActiva ? 'es-activa' : ''}
                      onClick={() => setFotoActiva(indice)}
                      aria-label={`Ver foto ${indice + 1}`}
                    >
                      <img src={url} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}

              {foto?.credito && <CreditoFoto credito={foto.credito} className="ficha__credito" />}
            </div>

            <div className="ficha__cuerpo">
              <div className="ficha__etiquetas">
                <EtiquetaReino reino={especie.reino} />
                {especie.endemica && <EtiquetaEndemica />}
                <EtiquetaConservacion estado={especie.estado_conservacion} />
              </div>

              <p className="ficha__cientifico">{especie.nombre_cientifico}</p>
              <h1>{especie.nombre_comun || especie.nombre_cientifico}</h1>
              {especie.autor_cientifico && (
                <p className="ficha__autor">{especie.autor_cientifico}</p>
              )}

              {especie.descripcion && <p className="ficha__descripcion">{especie.descripcion}</p>}

              <div className="ficha__acciones">
                <button
                  type="button"
                  className={`btn ${guardada ? 'btn--guardada' : 'btn--oscuro'}`}
                  onClick={() => alternar(especie)}
                  aria-pressed={guardada}
                >
                  {guardada ? 'Guardada en tu lista' : 'Guardar especie'}
                </button>
                <button type="button" className="btn btn--contorno-oscuro" onClick={compartir}>
                  Compartir
                </button>
                {aviso && <span className="ficha__aviso">{aviso}</span>}
              </div>

              <dl className="ficha__datos">
                <div>
                  <dt>Reino</dt>
                  <dd>
                    {info.etiqueta} <span>({info.cientifico})</span>
                  </dd>
                </div>
                {especie.genero_nombre && (
                  <div>
                    <dt>Género</dt>
                    <dd>{especie.genero_nombre}</dd>
                  </div>
                )}
                <div>
                  <dt>Conservación</dt>
                  <dd>{especie.estado_conservacion || 'Sin evaluación'}</dd>
                </div>
                {especie.fecha_publicacion && (
                  <div>
                    <dt>Publicada</dt>
                    <dd>{fechaLarga(especie.fecha_publicacion)}</dd>
                  </div>
                )}
              </dl>

              <Link
                to={`/encuentros?especie=${especie.id}`}
                className="enlace-texto ficha__encuentros"
              >
                Ver encuentros de esta especie <FlechaIcono />
              </Link>
            </div>
          </div>

          <div className="ficha__columnas">
            <section className="ficha__seccion">
              <p className="ceja">
                <span className="ceja__linea" />
                En el archipiélago
              </p>
              <h2>Hábitat y distribución</h2>

              {especie.habitat && (
                <div className="ficha__bloque">
                  <h3>Hábitat</h3>
                  <p>{especie.habitat}</p>
                </div>
              )}
              {especie.distribucion_chiloe && (
                <div className="ficha__bloque">
                  <h3>Distribución en Chiloé</h3>
                  <p>{especie.distribucion_chiloe}</p>
                </div>
              )}

              <div className="ficha__lugares">
                <span>
                  <PinIcono /> Archipiélago de Chiloé, Chile
                </span>
                {especie.fecha_publicacion && (
                  <span>
                    <CalendarioIcono /> Ficha publicada el{' '}
                    {fechaLarga(especie.fecha_publicacion)}
                  </span>
                )}
              </div>
            </section>

            {atributos.length > 0 && (
              <section className="ficha__seccion">
                <p className="ceja">
                  <span className="ceja__linea" />
                  Ficha naturalista
                </p>
                <h2>Rasgos y biología</h2>
                <dl className="ficha__atributos">
                  {atributos.map((atributo) => (
                    <div key={atributo.clave}>
                      <dt>{atributo.etiqueta}</dt>
                      <dd>{atributo.valor}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>

          {fuentes.length > 0 && (
            <section className="ficha__fuentes">
              <p className="ceja">
                <span className="ceja__linea" />
                Para seguir leyendo
              </p>
              <h2>Fuentes de la ficha</h2>
              <ul>
                {fuentes.map((fuente) => (
                  <li key={fuente}>
                    <EnlaceExternoIcono />
                    {fuente}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {relacionadas.length > 0 && (
            <section className="ficha__relacionadas">
              <div className="seccion-cabecera seccion-cabecera--fila">
                <div>
                  <p className="ceja">
                    <span className="ceja__linea" />
                    Mismo reino
                  </p>
                  <h2 className="titulo-seccion">Sigue explorando</h2>
                </div>
                <Link to={`/especies?reino=${especie.reino}`} className="enlace-texto">
                  Ver {info.etiqueta.toLowerCase()} <FlechaIcono />
                </Link>
              </div>
              <div className="grilla grilla--especies">
                {relacionadas.map((otra, indice) => (
                  <TarjetaEspecie key={otra.id} especie={otra} indice={indice} />
                ))}
              </div>
            </section>
          )}

          <div className="ficha__volver">
            <button type="button" className="btn btn--contorno-oscuro" onClick={() => navegar(-1)}>
              Volver
            </button>
            <Link to="/especies" className="enlace-texto">
              Todo el catálogo <FlechaIcono />
            </Link>
          </div>
        </div>
      </main>
      <Pie />
    </>
  );
}
