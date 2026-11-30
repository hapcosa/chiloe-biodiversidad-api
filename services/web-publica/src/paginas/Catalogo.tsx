import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listarEspecies } from '../api/cliente';
import type { Especie } from '../api/tipos';
import { Cabecera } from '../componentes/Cabecera';
import { Esqueletos, Vacio } from '../componentes/Estados';
import { CerrarIcono, BuscarIcono, FlechaIcono } from '../componentes/Iconos';
import { Pie } from '../componentes/Pie';
import { TarjetaEspecie } from '../componentes/TarjetaEspecie';
import { ESTADOS_FILTRO, ORDEN_REINOS, REINOS_INFO } from '../datos/reinos';
import type { Reino } from '../api/tipos';
import { plural } from '../util/formato';

const POR_PAGINA = 24;

export function Catalogo() {
  const [params, setParams] = useSearchParams();
  const reino = (params.get('reino') ?? '') as Reino | '';
  const q = params.get('q') ?? '';
  const conservacion = params.get('conservacion') ?? '';
  const endemica = params.get('endemica') === '1';

  const [texto, setTexto] = useState(q);
  const [especies, setEspecies] = useState<Especie[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const peticion = useRef(0);

  // La URL es la fuente de verdad: permite compartir una búsqueda y volver
  // atrás sin perder los filtros.
  const actualizar = useCallback(
    (cambios: Record<string, string | null>) => {
      setParams((actuales) => {
        const siguientes = new URLSearchParams(actuales);
        for (const [clave, valor] of Object.entries(cambios)) {
          if (valor === null || valor === '') siguientes.delete(clave);
          else siguientes.set(clave, valor);
        }
        return siguientes;
      });
    },
    [setParams],
  );

  // El texto se escribe sin tocar la URL en cada tecla; 350 ms después se
  // dispara una sola consulta.
  useEffect(() => {
    if (texto === q) return;
    const temporizador = window.setTimeout(() => actualizar({ q: texto || null }), 350);
    return () => window.clearTimeout(temporizador);
  }, [texto, q, actualizar]);

  useEffect(() => {
    setTexto(q);
  }, [q]);

  useEffect(() => {
    const control = new AbortController();
    const id = ++peticion.current;
    setCargando(true);
    setError(null);

    listarEspecies(
      {
        reino: reino || undefined,
        q: q || undefined,
        conservacion: conservacion || undefined,
        endemica: endemica || undefined,
        orderby: q ? 'nombre_comun' : 'created_at',
        orderdir: q ? 'asc' : 'desc',
        limit: POR_PAGINA,
        offset: 0,
      },
      control.signal,
    )
      .then((respuesta) => {
        if (id !== peticion.current) return;
        setEspecies(respuesta.data);
        setTotal(respuesta.paginacion.total);
      })
      .catch((fallo: unknown) => {
        if (control.signal.aborted) return;
        setError(
          fallo instanceof Error
            ? fallo.message
            : 'No pudimos cargar el catálogo. Intenta de nuevo.',
        );
      })
      .finally(() => {
        if (id === peticion.current) setCargando(false);
      });

    return () => control.abort();
  }, [reino, q, conservacion, endemica]);

  const verMas = async () => {
    setCargandoMas(true);
    try {
      const respuesta = await listarEspecies({
        reino: reino || undefined,
        q: q || undefined,
        conservacion: conservacion || undefined,
        endemica: endemica || undefined,
        orderby: q ? 'nombre_comun' : 'created_at',
        orderdir: q ? 'asc' : 'desc',
        limit: POR_PAGINA,
        offset: especies.length,
      });
      setEspecies((actuales) => [...actuales, ...respuesta.data]);
      setTotal(respuesta.paginacion.total);
    } catch {
      setError('No pudimos cargar más especies. Intenta de nuevo.');
    } finally {
      setCargandoMas(false);
    }
  };

  const limpiar = () => {
    setTexto('');
    setParams(new URLSearchParams());
  };

  const hayFiltros = Boolean(q || reino || conservacion || endemica);
  const infoReino = reino ? REINOS_INFO[reino] : null;

  return (
    <>
      <Cabecera />
      <main className="pagina-catalogo">
        <header className="cabecera-pagina">
          <div className="contenedor">
            <nav className="migas" aria-label="Migas de pan">
              <Link to="/">Inicio</Link>
              <span>/</span>
              <span>{infoReino ? infoReino.etiqueta : 'Especies'}</span>
            </nav>

            <p className="ceja">
              <span className="ceja__linea" />
              Catálogo vivo
            </p>
            <h1 className="titulo-pagina">
              {infoReino ? (
                <>
                  {infoReino.etiqueta} de
                  <br />
                  <em>Chiloé</em>
                </>
              ) : (
                <>
                  Especies que habitan
                  <br />
                  <em>el archipiélago</em>
                </>
              )}
            </h1>
            <p className="entrada-pagina">
              {infoReino
                ? infoReino.descripcion
                : 'Fichas breves para reconocer la flora, la fauna y los hongos de Chiloé. Busca por nombre común, nombre científico o elige un reino.'}
            </p>
          </div>
        </header>

        <section className="catalogo">
          <div className="contenedor">
            <div className="barra-filtros">
              <label className="buscador">
                <BuscarIcono className="buscador__icono" />
                <input
                  type="search"
                  value={texto}
                  onChange={(evento) => setTexto(evento.target.value)}
                  placeholder="Busca una especie…"
                  aria-label="Buscar por nombre común o científico"
                />
                {texto && (
                  <button
                    type="button"
                    className="buscador__limpiar"
                    onClick={() => setTexto('')}
                    aria-label="Borrar búsqueda"
                  >
                    <CerrarIcono />
                  </button>
                )}
              </label>

              <div className="filtros-reino" role="group" aria-label="Filtrar por reino">
                <button
                  type="button"
                  className={`filtro ${!reino ? 'es-activo' : ''}`}
                  onClick={() => actualizar({ reino: null })}
                  aria-pressed={!reino}
                >
                  Todas
                </button>
                {ORDEN_REINOS.map((clave) => (
                  <button
                    key={clave}
                    type="button"
                    className={`filtro ${reino === clave ? 'es-activo' : ''}`}
                    onClick={() => actualizar({ reino: reino === clave ? null : clave })}
                    aria-pressed={reino === clave}
                  >
                    {REINOS_INFO[clave].etiqueta}
                  </button>
                ))}
              </div>

              <label className="selector">
                <span className="sr-only">Filtrar por estado de conservación</span>
                <select
                  value={conservacion}
                  onChange={(evento) =>
                    actualizar({ conservacion: evento.target.value || null })
                  }
                >
                  <option value="">Todos los estados</option>
                  {ESTADOS_FILTRO.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className={`filtro-endemica ${endemica ? 'es-activo' : ''}`}
                onClick={() => actualizar({ endemica: endemica ? null : '1' })}
                aria-pressed={endemica}
              >
                Endémicas
              </button>
            </div>

            <div className="catalogo__meta">
              <p aria-live="polite">
                {cargando ? 'Buscando…' : plural(total, 'especie', 'especies')}
                {infoReino && ` · ${infoReino.etiqueta}`}
                {conservacion && ` · ${conservacion}`}
                {endemica && ' · endémicas de Chile'}
              </p>
              {hayFiltros && (
                <button type="button" className="limpiar-filtros" onClick={limpiar}>
                  Limpiar filtros
                </button>
              )}
            </div>

            {cargando ? (
              <Esqueletos cantidad={8} />
            ) : error ? (
              <Vacio
                titulo="No pudimos consultar el catálogo"
                texto={error}
                accion={
                  <button type="button" className="btn btn--oscuro" onClick={() => location.reload()}>
                    Reintentar
                  </button>
                }
              />
            ) : especies.length === 0 ? (
              <Vacio
                titulo="No encontramos esa especie"
                texto="Prueba con otro nombre o quita algunos filtros para seguir explorando."
                accion={
                  <button type="button" className="btn btn--oscuro" onClick={limpiar}>
                    Ver todas las especies
                  </button>
                }
              />
            ) : (
              <>
                <div className="grilla grilla--especies">
                  {especies.map((especie, indice) => (
                    <TarjetaEspecie
                      key={especie.id}
                      especie={especie}
                      indice={indice % POR_PAGINA}
                    />
                  ))}
                </div>

                {especies.length < total && (
                  <div className="cargar-mas">
                    <button
                      type="button"
                      className="btn btn--contorno-oscuro"
                      onClick={verMas}
                      disabled={cargandoMas}
                    >
                      {cargandoMas ? 'Cargando…' : `Ver más especies (${total - especies.length})`}
                      {!cargandoMas && <FlechaIcono />}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <Pie />
    </>
  );
}
