import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listarAvistamientos, listarEspecies } from '../api/cliente';
import type { Avistamiento, Especie } from '../api/tipos';
import { Cabecera } from '../componentes/Cabecera';
import { Esqueletos, Vacio } from '../componentes/Estados';
import { FlechaIcono, DadoIcono, ArbolIcono, AguaIcono, OlaIcono } from '../componentes/Iconos';
import { CreditoFoto } from '../componentes/CreditoFoto';
import { Pie } from '../componentes/Pie';
import { TarjetaEspecie } from '../componentes/TarjetaEspecie';
import { TarjetaEncuentro } from '../componentes/TarjetaEncuentro';
import { ORDEN_REINOS, REINOS_INFO } from '../datos/reinos';
import { fotoDeEspecie } from '../datos/fotos';
import { plural } from '../util/formato';

const TERRITORIOS = [
  {
    icono: ArbolIcono,
    numero: '01',
    titulo: 'Bosque templado húmedo',
    texto:
      'Coigües, ulmos y mañíos forman doseles que retienen la humedad y albergan musgos, helechos, aves y mamíferos.',
  },
  {
    icono: AguaIcono,
    numero: '02',
    titulo: 'Turberas y humedales',
    texto:
      'Los suelos anegados almacenan carbono y son refugio de plantas carnívoras, anfibios y aves acuáticas.',
  },
  {
    icono: OlaIcono,
    numero: '03',
    titulo: 'Mar y canales',
    texto:
      'Corrientes frías y fiordos sostienen bosques de algas, nutrias, delfines y aves marinas que cruzan el archipiélago.',
  },
];

export function Inicio() {
  const [especies, setEspecies] = useState<Especie[]>([]);
  const [total, setTotal] = useState(0);
  const [endemicas, setEndemicas] = useState(0);
  const [encuentros, setEncuentros] = useState<Avistamiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navegar = useNavigate();

  useEffect(() => {
    const control = new AbortController();

    Promise.allSettled([
      listarEspecies(
        { limit: 200, orderby: 'created_at', orderdir: 'desc' },
        control.signal,
      ),
      listarEspecies({ limit: 1, endemica: true }, control.signal),
      listarAvistamientos({ limit: 3 }, control.signal),
    ]).then(([catalogo, endemicasRes, encuentrosRes]) => {
      if (control.signal.aborted) return;

      if (catalogo.status === 'fulfilled') {
        setEspecies(catalogo.value.data);
        setTotal(catalogo.value.paginacion.total);
      } else {
        setError('No pudimos cargar el catálogo. Intenta recargar la página.');
      }

      if (endemicasRes.status === 'fulfilled') {
        setEndemicas(endemicasRes.value.paginacion.total);
      }
      if (encuentrosRes.status === 'fulfilled') {
        setEncuentros(encuentrosRes.value.data);
      }
      setCargando(false);
    });

    return () => control.abort();
  }, []);

  const porReino = useMemo(() => {
    const cuenta: Record<string, number> = {};
    for (const especie of especies) {
      cuenta[especie.reino] = (cuenta[especie.reino] ?? 0) + 1;
    }
    return cuenta;
  }, [especies]);

  const destacadas = useMemo(() => {
    const conFoto = especies.filter((especie) => fotoDeEspecie(especie));
    const resto = especies.filter((especie) => !fotoDeEspecie(especie));
    return [...conFoto, ...resto].slice(0, 8);
  }, [especies]);

  // El fondo del hero es una foto real del catálogo, con su crédito: no hay
  // imagen de relleno sin atribución. Sin fotos queda el verde bosque.
  const fotoHero = useMemo(() => {
    for (const especie of especies) {
      const foto = fotoDeEspecie(especie);
      if (foto) return foto;
    }
    return null;
  }, [especies]);

  const alAzar = () => {
    const elegida = especies[Math.floor(Math.random() * especies.length)];
    if (elegida) navegar(`/especies/${elegida.id}`);
  };

  return (
    <>
      <section className="hero" id="inicio">
        {fotoHero && (
          <div
            className="hero__fondo"
            aria-hidden="true"
            style={{ backgroundImage: `url("${encodeURI(fotoHero.url)}")` }}
          />
        )}
        <div className="hero__sombra" aria-hidden="true" />
        <Cabecera sobreHero clima />

        <div className="contenedor hero__contenido">
          <p className="ceja ceja--clara">
            <span className="ceja__linea" />
            Archipiélago de Chiloé · Chile
          </p>

          <h1 className="hero__titulo">
            La vida silvestre
            <br />
            <em>de Chiloé</em>
          </h1>

          <p className="hero__entrada">
            Entre bosques templados, turberas y canales fríos vive una biodiversidad que
            merece ser contada. Explora {total > 0 ? total : 'las'} especies nativas del
            archipiélago y descubre sus historias.
          </p>

          <div className="hero__acciones">
            <Link to="/especies" className="btn btn--oro">
              Explorar el catálogo <FlechaIcono />
            </Link>
            <button type="button" className="btn btn--cristal" onClick={alAzar}>
              <DadoIcono /> Sorpréndeme
            </button>
          </div>

          <div className="hero__cifras">
            <div>
              <strong>{total > 0 ? total : '—'}</strong>
              <span>especies</span>
            </div>
            <div>
              <strong>5</strong>
              <span>reinos</span>
            </div>
            <div>
              <strong>{endemicas > 0 ? endemicas : '—'}</strong>
              <span>endémicas de Chile</span>
            </div>
          </div>
        </div>

        <a href="#reinos" className="hero__scroll" aria-label="Bajar a los reinos">
          <span />
        </a>

        {fotoHero?.credito && <CreditoFoto credito={fotoHero.credito} className="hero__credito" />}
      </section>

      <main>
        <section className="reinos" id="reinos">
          <div className="contenedor">
            <div className="seccion-cabecera">
              <p className="ceja">
                <span className="ceja__linea" />
                Cinco reinos, un archipiélago
              </p>
              <h2 className="titulo-seccion">
                Toda la vida cabe
                <br />
                <em>en una isla</em>
              </h2>
              <p className="seccion-entrada">
                Del zorro chilote a la bacteria del suelo, el catálogo reúne las formas de
                vida que comparten bosques, humedales y canales. Elige un reino para
                empezar.
              </p>
            </div>

            <div className="reinos__grilla">
              {ORDEN_REINOS.map((reino, indice) => {
                const info = REINOS_INFO[reino];
                return (
                  <Link
                    key={reino}
                    to={`/especies?reino=${reino}`}
                    className="reino-card"
                    style={
                      {
                        '--reino-color': info.color,
                        '--retraso': `${indice * 60}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <span className="reino-card__numero">0{indice + 1}</span>
                    <span className="reino-card__nombre">{info.cientifico}</span>
                    <h3>{info.etiqueta}</h3>
                    <p>{info.descripcion}</p>
                    <span className="reino-card__pie">
                      {porReino[reino] ?? 0} especies <FlechaIcono />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="destacadas">
          <div className="contenedor">
            <div className="seccion-cabecera seccion-cabecera--fila">
              <div>
                <p className="ceja">
                  <span className="ceja__linea" />
                  Catálogo vivo
                </p>
                <h2 className="titulo-seccion">
                  Especies para
                  <br />
                  <em>reconocer</em>
                </h2>
              </div>
              <Link to="/especies" className="enlace-texto">
                Ver todas <FlechaIcono />
              </Link>
            </div>

            {cargando ? (
              <Esqueletos />
            ) : error ? (
              <Vacio
                titulo="El catálogo no respondió"
                texto={error}
                accion={
                  <button type="button" className="btn btn--oscuro" onClick={() => location.reload()}>
                    Reintentar
                  </button>
                }
              />
            ) : destacadas.length === 0 ? (
              <Vacio
                titulo="Todavía no hay fichas publicadas"
                texto="Cuando la curaduría publique las primeras especies, aparecerán aquí."
              />
            ) : (
              <div className="grilla grilla--especies">
                {destacadas.map((especie, indice) => (
                  <TarjetaEspecie key={especie.id} especie={especie} indice={indice} />
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="territorio" id="territorio">
          <div className="contenedor territorio__grilla">
            <div className="territorio__intro">
              <p className="ceja ceja--clara">
                <span className="ceja__linea" />
                Territorio
              </p>
              <h2 className="titulo-seccion titulo-seccion--claro">
                Un archipiélago
                <br />
                <em>entre bosques y mar</em>
              </h2>
              <p className="seccion-entrada seccion-entrada--clara">
                Chiloé es mucho más que una isla: es un mosaico de bosques húmedos,
                turberas, humedales y canales. Cada paisaje sostiene una comunidad de vida
                distinta y conectada.
              </p>
              <Link to="/especies" className="enlace-texto enlace-texto--claro">
                Volver al catálogo <FlechaIcono />
              </Link>
            </div>

            <div className="territorio__tarjetas">
              {TERRITORIOS.map(({ icono: Icono, numero, titulo, texto }) => (
                <article className="territorio-card" key={numero}>
                  <span className="territorio-card__numero">{numero}</span>
                  <span className="territorio-card__icono">
                    <Icono />
                  </span>
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="comunidad">
          <div className="contenedor">
            <div className="seccion-cabecera seccion-cabecera--fila">
              <div>
                <p className="ceja">
                  <span className="ceja__linea" />
                  Comunidad
                </p>
                <h2 className="titulo-seccion">
                  Encuentros
                  <br />
                  <em>del archipiélago</em>
                </h2>
              </div>
              <Link to="/encuentros" className="enlace-texto">
                Ver encuentros <FlechaIcono />
              </Link>
            </div>

            {encuentros.length > 0 ? (
              <div className="grilla grilla--encuentros">
                {encuentros.map((encuentro) => (
                  <TarjetaEncuentro key={encuentro.id} encuentro={encuentro} />
                ))}
              </div>
            ) : (
              <div className="comunidad__vacia">
                <div className="comunidad__texto">
                  <h3>La comunidad todavía no publica encuentros</h3>
                  <p>
                    Desde la app móvil, cada persona puede fotografiar lo que encuentra,
                    compartir el lugar y ayudar a identificar la especie. Los encuentros
                    aprobados aparecerán aquí.
                  </p>
                  <Link to="/especies" className="btn btn--oscuro">
                    Mientras tanto, explora las fichas <FlechaIcono />
                  </Link>
                </div>
                <div className="comunidad__cita">
                  <p>
                    «La isla no se termina en la costa: sigue en cada nombre que aprendemos
                    a decir.»
                  </p>
                  <span>Cuaderno de campo · Chiloé</span>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="cierre">
          <div className="contenedor cierre__interior">
            <p className="ceja ceja--clara">
              <span className="ceja__linea" />
              {plural(total, 'ficha disponible', 'fichas disponibles')}
            </p>
            <h2>
              Cada nombre es
              <br />
              <em>una puerta al bosque</em>
            </h2>
            <p>
              Busca por nombre común, nombre científico o reino. Guarda tus especies
              favoritas y vuelve a ellas cuando quieras.
            </p>
            <Link to="/especies" className="btn btn--oro">
              Entrar al catálogo <FlechaIcono />
            </Link>
          </div>
        </section>
      </main>

      <Pie />
    </>
  );
}
