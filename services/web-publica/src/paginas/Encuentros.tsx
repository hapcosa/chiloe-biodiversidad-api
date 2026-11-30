import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listarAvistamientos, listarEspecies } from '../api/cliente';
import type { Avistamiento, GradoIdentificacion, Reino } from '../api/tipos';
import { Cabecera } from '../componentes/Cabecera';
import { Esqueletos, Vacio } from '../componentes/Estados';
import { FlechaIcono } from '../componentes/Iconos';
import { Pie } from '../componentes/Pie';
import { TarjetaEncuentro } from '../componentes/TarjetaEncuentro';
import { GRADOS, ORDEN_REINOS, REINOS_INFO } from '../datos/reinos';
import { plural } from '../util/formato';

const POR_PAGINA = 12;
const GRADOS_ORDEN: GradoIdentificacion[] = [
  'sin_identificar',
  'en_discusion',
  'investigacion',
];

export function Encuentros() {
  const [params, setParams] = useSearchParams();
  const reino = (params.get('reino') ?? '') as Reino | '';
  const grado = (params.get('grado') ?? '') as GradoIdentificacion | '';
  const especieId = Number(params.get('especie') ?? '') || null;

  const [encuentros, setEncuentros] = useState<Avistamiento[]>([]);
  const [nombres, setNombres] = useState<Record<number, string>>({});
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    const control = new AbortController();
    setCargando(true);
    setError(null);

    Promise.allSettled([
      listarAvistamientos(
        {
          reino: reino || undefined,
          grado_identificacion: grado || undefined,
          especie_id: especieId ?? undefined,
          limit: POR_PAGINA,
          offset: 0,
        },
        control.signal,
      ),
      listarEspecies({ limit: 200, orderby: 'nombre_comun' }, control.signal),
    ]).then(([encuentrosRes, especiesRes]) => {
      if (control.signal.aborted) return;

      if (encuentrosRes.status === 'fulfilled') {
        setEncuentros(encuentrosRes.value.data);
        setTotal(encuentrosRes.value.paginacion.total);
      } else {
        setError('No pudimos cargar los encuentros. Intenta de nuevo.');
      }

      if (especiesRes.status === 'fulfilled') {
        setNombres(
          Object.fromEntries(
            especiesRes.value.data.map((especie) => [
              especie.id,
              especie.nombre_comun || especie.nombre_cientifico,
            ]),
          ),
        );
      }

      setCargando(false);
    });

    return () => control.abort();
  }, [reino, grado, especieId]);

  const verMas = async () => {
    setCargandoMas(true);
    try {
      const respuesta = await listarAvistamientos({
        reino: reino || undefined,
        grado_identificacion: grado || undefined,
        especie_id: especieId ?? undefined,
        limit: POR_PAGINA,
        offset: encuentros.length,
      });
      setEncuentros((actuales) => [...actuales, ...respuesta.data]);
      setTotal(respuesta.paginacion.total);
    } catch {
      setError('No pudimos cargar más encuentros. Intenta de nuevo.');
    } finally {
      setCargandoMas(false);
    }
  };

  const nombreFiltrado = useMemo(
    () => (especieId ? nombres[especieId] : null),
    [especieId, nombres],
  );
  const hayFiltros = Boolean(reino || grado || especieId);

  return (
    <>
      <Cabecera />
      <main className="pagina-encuentros">
        <header className="cabecera-pagina">
          <div className="contenedor">
            <nav className="migas" aria-label="Migas de pan">
              <Link to="/">Inicio</Link>
              <span>/</span>
              <span>Encuentros</span>
            </nav>
            <p className="ceja">
              <span className="ceja__linea" />
              Comunidad
            </p>
            <h1 className="titulo-pagina">
              Lo que la isla
              <br />
              <em>nos muestra</em>
            </h1>
            <p className="entrada-pagina">
              Fotografías y observaciones compartidas desde la app. Cada encuentro es una
              pista sobre dónde y cuándo aparece la vida silvestre del archipiélago.
            </p>
          </div>
        </header>

        <section className="encuentros-contenido">
          <div className="contenedor">
            {especieId && (
              <div className="aviso-filtro">
                <span>
                  Mostrando encuentros de <strong>{nombreFiltrado ?? 'esta especie'}</strong>
                  {nombreFiltrado && (
                    <Link to={`/especies/${especieId}`} className="enlace-texto">
                      Ver ficha <FlechaIcono />
                    </Link>
                  )}
                </span>
                <button type="button" onClick={() => actualizar({ especie: null })}>
                  Quitar filtro
                </button>
              </div>
            )}

            <div className="barra-filtros barra-filtros--encuentros">
              <div className="filtros-reino" role="group" aria-label="Filtrar por reino">
                <button
                  type="button"
                  className={`filtro ${!reino ? 'es-activo' : ''}`}
                  onClick={() => actualizar({ reino: null })}
                  aria-pressed={!reino}
                >
                  Todos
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
                <span className="sr-only">Filtrar por grado de identificación</span>
                <select
                  value={grado}
                  onChange={(evento) =>
                    actualizar({ grado: evento.target.value || null })
                  }
                >
                  <option value="">Cualquier identificación</option>
                  {GRADOS_ORDEN.map((clave) => (
                    <option key={clave} value={clave}>
                      {GRADOS[clave]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="catalogo__meta">
              <p aria-live="polite">
                {cargando ? 'Buscando…' : plural(total, 'encuentro', 'encuentros')}
                {reino && ` · ${REINOS_INFO[reino].etiqueta}`}
              </p>
              {hayFiltros && (
                <button
                  type="button"
                  className="limpiar-filtros"
                  onClick={() => setParams(new URLSearchParams())}
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            {cargando ? (
              <Esqueletos cantidad={6} />
            ) : error ? (
              <Vacio
                titulo="No pudimos abrir los encuentros"
                texto={error}
                accion={
                  <button type="button" className="btn btn--oscuro" onClick={() => location.reload()}>
                    Reintentar
                  </button>
                }
              />
            ) : encuentros.length === 0 ? (
              <Vacio
                titulo={
                  hayFiltros
                    ? 'No hay encuentros con esos filtros'
                    : 'Todavía no hay encuentros publicados'
                }
                texto={
                  hayFiltros
                    ? 'Prueba con otro reino o quita los filtros para ver toda la comunidad.'
                    : 'Los encuentros compartidos desde la app aparecen aquí después de la moderación. Mientras tanto, el catálogo sigue creciendo.'
                }
                accion={
                  hayFiltros ? (
                    <button
                      type="button"
                      className="btn btn--oscuro"
                      onClick={() => setParams(new URLSearchParams())}
                    >
                      Ver todos los encuentros
                    </button>
                  ) : (
                    <Link to="/especies" className="btn btn--oscuro">
                      Explorar especies <FlechaIcono />
                    </Link>
                  )
                }
              />
            ) : (
              <>
                <div className="grilla grilla--encuentros">
                  {encuentros.map((encuentro) => (
                    <TarjetaEncuentro
                      key={encuentro.id}
                      encuentro={encuentro}
                      nombreEspecie={
                        encuentro.especie_id ? nombres[encuentro.especie_id] : undefined
                      }
                    />
                  ))}
                </div>

                {encuentros.length < total && (
                  <div className="cargar-mas">
                    <button
                      type="button"
                      className="btn btn--contorno-oscuro"
                      onClick={verMas}
                      disabled={cargandoMas}
                    >
                      {cargandoMas
                        ? 'Cargando…'
                        : `Ver más encuentros (${total - encuentros.length})`}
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
