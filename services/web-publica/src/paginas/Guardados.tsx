import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarEspecies } from '../api/cliente';
import type { Especie } from '../api/tipos';
import { Cabecera } from '../componentes/Cabecera';
import { Esqueletos, Vacio } from '../componentes/Estados';
import { EtiquetaReino } from '../componentes/Etiquetas';
import { FlechaIcono, MarcadorIcono } from '../componentes/Iconos';
import { Pie } from '../componentes/Pie';
import { TarjetaEspecie } from '../componentes/TarjetaEspecie';
import { useGuardados } from '../contexto/Guardados';
import { REINOS_INFO } from '../datos/reinos';
import { plural } from '../util/formato';

export function Guardados() {
  const { guardadas, quitar } = useGuardados();
  const [catalogo, setCatalogo] = useState<Especie[] | null>(null);

  useEffect(() => {
    const control = new AbortController();
    listarEspecies({ limit: 200, orderby: 'nombre_comun' }, control.signal)
      .then((respuesta) => setCatalogo(respuesta.data))
      .catch(() => setCatalogo([]));
    return () => control.abort();
  }, []);

  const porId = useMemo(() => {
    const mapa = new Map<number, Especie>();
    for (const especie of catalogo ?? []) mapa.set(especie.id, especie);
    return mapa;
  }, [catalogo]);

  const completas = useMemo(
    () =>
      guardadas
        .map((guardada) => porId.get(guardada.id))
        .filter((especie): especie is Especie => Boolean(especie)),
    [guardadas, porId],
  );

  const sinFicha = guardadas.filter((guardada) => !porId.has(guardada.id));

  return (
    <>
      <Cabecera />
      <main className="pagina-guardados">
        <header className="cabecera-pagina">
          <div className="contenedor">
            <nav className="migas" aria-label="Migas de pan">
              <Link to="/">Inicio</Link>
              <span>/</span>
              <span>Guardados</span>
            </nav>
            <p className="ceja">
              <span className="ceja__linea" />
              Tu cuaderno de campo
            </p>
            <h1 className="titulo-pagina">
              Especies que
              <br />
              <em>quieres volver a ver</em>
            </h1>
            <p className="entrada-pagina">
              {guardadas.length === 0
                ? 'Cuando una ficha te interese, guárdala con el corazón y la encontrarás acá.'
                : `Tienes ${plural(guardadas.length, 'especie guardada', 'especies guardadas')}. La lista se conserva en este navegador, sin crear una cuenta.`}
            </p>
          </div>
        </header>

        <section className="guardados-contenido">
          <div className="contenedor">
            {guardadas.length === 0 ? (
              <Vacio
                titulo="Tu cuaderno está en blanco"
                texto="Explora el catálogo y toca el corazón de las fichas que quieras conservar. Quedan guardadas solo en este dispositivo."
                accion={
                  <Link to="/especies" className="btn btn--oscuro">
                    Explorar el catálogo <FlechaIcono />
                  </Link>
                }
              />
            ) : catalogo === null ? (
              <Esqueletos cantidad={Math.min(guardadas.length, 4)} />
            ) : (
              <>
                {completas.length > 0 && (
                  <div className="grilla grilla--especies">
                    {completas.map((especie, indice) => (
                      <TarjetaEspecie key={especie.id} especie={especie} indice={indice} />
                    ))}
                  </div>
                )}

                {sinFicha.length > 0 && (
                  <div className="guardados-antiguos">
                    <h2>Guardadas que ya no están publicadas</h2>
                    <p>
                      Conservamos el recuerdo, pero la ficha ya no forma parte del catálogo
                      público.
                    </p>
                    <ul>
                      {sinFicha.map((guardada) => {
                        const info = REINOS_INFO[guardada.reino];
                        return (
                          <li key={guardada.id}>
                            <div className="guardado-huerfano">
                              {guardada.foto ? (
                                <img src={guardada.foto} alt="" />
                              ) : (
                                <span
                                  className="guardado-huerfano__vacio"
                                  style={{ '--reino-color': info.color } as React.CSSProperties}
                                />
                              )}
                              <div>
                                <EtiquetaReino reino={guardada.reino} compacta />
                                <h3>{guardada.nombre_comun}</h3>
                                <p>{guardada.nombre_cientifico}</p>
                              </div>
                              <button type="button" onClick={() => quitar(guardada.id)}>
                                Quitar
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                <p className="guardados-nota">
                  <MarcadorIcono /> Guardado en este navegador. Si cambias de equipo o
                  borras los datos del sitio, la lista se pierde.
                </p>
              </>
            )}
          </div>
        </section>
      </main>
      <Pie />
    </>
  );
}
