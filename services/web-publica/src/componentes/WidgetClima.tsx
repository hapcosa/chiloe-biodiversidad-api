import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, obtenerClima, obtenerMareas } from '../api/cliente';
import type { BloqueClima, Clima, DiaClima, EventoMarea, Mareas } from '../api/tipos';
import {
  CASTRO,
  FRANJAS,
  NIVELES,
  etiquetaDeEstado,
  fechaLocal,
  haceCuanto,
  hora,
  iconoDeEstado,
  lluvia,
  nombreDelDia,
  rangoHoras,
  redondearCoordenada,
  temperatura,
  viento,
} from '../datos/clima';
import { enlaceSeguro } from '../datos/fotos';
import { TIPOS_MAREA, altura, distancia, estadoMarea, mareasDelDia } from '../datos/mareas';
import { esDeNoche, solDelDia } from '../util/sol';
import {
  AmanecerIcono,
  AtardecerIcono,
  BajaIcono,
  CerrarIcono,
  GotaIcono,
  IconoClima,
  OlaIcono,
  PinIcono,
  SubeIcono,
  UbicacionIcono,
  VientoIcono,
} from './Iconos';

type Origen = 'castro' | 'gps';

interface Punto {
  lat: number;
  lng: number;
  origen: Origen;
}

const PUNTO_CASTRO: Punto = { ...CASTRO, origen: 'castro' };
const geolocalizacion = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;

// La ubicación solo viaja a nuestro backend, y ya redondeada (ver
// redondearCoordenada).
function pedirPosicion(): Promise<Punto> {
  return new Promise((resolver, rechazar) => {
    if (!geolocalizacion) {
      rechazar(new Error('geolocation unavailable'));
      return;
    }
    geolocalizacion.getCurrentPosition(
      (posicion) =>
        resolver({
          lat: redondearCoordenada(posicion.coords.latitude),
          lng: redondearCoordenada(posicion.coords.longitude),
          origen: 'gps',
        }),
      rechazar,
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 30 * 60_000 },
    );
  });
}

// Solo se usa el GPS sin preguntar si la persona ya dio permiso antes: el
// diálogo del navegador aparece únicamente cuando toca "Usar mi ubicación".
async function permisoYaConcedido(): Promise<boolean> {
  try {
    const estado = await navigator.permissions?.query({ name: 'geolocation' });
    return estado?.state === 'granted';
  } catch {
    return false;
  }
}

export function WidgetClima({ claro = false }: { claro?: boolean }) {
  // null mientras se averigua si hay permiso de ubicación, para no pedir el
  // clima de Castro y cambiarlo un instante después.
  const [punto, setPunto] = useState<Punto | null>(null);
  const [clima, setClima] = useState<Clima | null>(null);
  const [mareas, setMareas] = useState<Mareas | null>(null);
  const [nota, setNota] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [abierta, setAbierta] = useState(false);
  const [ahora, setAhora] = useState(() => new Date());
  const dialogo = useRef<HTMLDialogElement>(null);

  const usarGps = useCallback(async () => {
    setBuscando(true);
    try {
      setPunto(await pedirPosicion());
      setNota(null);
    } catch {
      setNota('No pudimos obtener tu ubicación. Mostramos el clima de Castro.');
      setPunto((actual) => actual ?? PUNTO_CASTRO);
    } finally {
      setBuscando(false);
    }
  }, []);

  useEffect(() => {
    let vigente = true;
    permisoYaConcedido().then((concedido) => {
      if (!vigente) return;
      if (concedido) void usarGps();
      else setPunto(PUNTO_CASTRO);
    });
    return () => {
      vigente = false;
    };
  }, [usarGps]);

  useEffect(() => {
    if (!punto) return;
    const control = new AbortController();
    obtenerClima(punto.lat, punto.lng, control.signal)
      .then((datos) => {
        setClima(datos);
        setAhora(new Date());
      })
      .catch((fallo: unknown) => {
        if (control.signal.aborted) return;
        if (punto.origen !== 'gps') return;
        setNota(
          fallo instanceof ApiError && fallo.status === 422
            ? 'Tu ubicación está fuera de Chiloé. Mostramos el clima de Castro.'
            : 'No pudimos consultar el clima de tu zona. Mostramos el de Castro.',
        );
        setPunto(PUNTO_CASTRO);
      });
    return () => control.abort();
  }, [punto]);

  // Las mareas son un extra: si no hay tabla cargada o el puerto queda lejos,
  // la hoja simplemente no las muestra.
  useEffect(() => {
    if (!punto) return;
    const control = new AbortController();
    obtenerMareas(punto.lat, punto.lng, control.signal)
      .then(setMareas)
      .catch(() => {
        if (!control.signal.aborted) setMareas(null);
      });
    return () => control.abort();
  }, [punto]);

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (abierta && !elemento.open) elemento.showModal();
    if (!abierta && elemento.open) elemento.close();
  }, [abierta, clima]);

  useEffect(() => {
    if (!abierta) return;
    setAhora(new Date());
    const reloj = window.setInterval(() => setAhora(new Date()), 60_000);
    return () => window.clearInterval(reloj);
  }, [abierta]);

  const deNoche = useMemo(() => {
    if (!clima) return false;
    const instante = clima.ahora.instante ? new Date(clima.ahora.instante) : ahora;
    const sol = solDelDia(fechaLocal(instante), clima.ubicacion.lat, clima.ubicacion.lng);
    return esDeNoche(instante, sol);
  }, [clima, ahora]);

  // Sin datos (servicio caído, 503) no se muestra nada: un icono vacío en la
  // cabecera no ayuda a nadie.
  if (!clima) return null;

  const enGps = punto?.origen === 'gps';
  const lugar = enGps ? 'tu zona' : 'Castro';
  const estado = etiquetaDeEstado(clima.ahora.estado);

  return (
    <>
      <button
        type="button"
        className={`clima-chip ${claro ? 'clima-chip--claro' : ''}`}
        onClick={() => setAbierta(true)}
        aria-haspopup="dialog"
        aria-label={`Clima en ${lugar}: ${temperatura(clima.ahora.temp_c)}, ${estado}. Ver pronóstico para salir`}
      >
        <IconoClima tipo={iconoDeEstado(clima.ahora.estado, deNoche)} />
        <span>{temperatura(clima.ahora.temp_c)}</span>
      </button>

      <dialog
        ref={dialogo}
        className="hoja-clima"
        aria-labelledby="hoja-clima-titulo"
        onClose={() => setAbierta(false)}
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) setAbierta(false);
        }}
      >
        <div className="hoja-clima__panel">
          <header className="hoja-clima__cabecera">
            <div>
              <p className="ceja hoja-clima__lugar">
                <PinIcono /> {enGps ? 'Cerca de ti' : 'Castro'}
              </p>
              <h2 id="hoja-clima-titulo">¿Salimos al terreno?</h2>
            </div>
            <button
              type="button"
              className="hoja-clima__cerrar"
              onClick={() => setAbierta(false)}
              aria-label="Cerrar el pronóstico"
            >
              <CerrarIcono />
            </button>
          </header>

          {clima.desactualizado && (
            <p className="hoja-clima__aviso" role="status">
              No pudimos actualizar el pronóstico. Estos datos son de{' '}
              {haceCuanto(clima.actualizado, ahora)} y pueden haber
              cambiado.
            </p>
          )}

          <section className="hoja-clima__ahora" aria-label="Ahora">
            <IconoClima tipo={iconoDeEstado(clima.ahora.estado, deNoche)} />
            <div>
              <strong>{temperatura(clima.ahora.temp_c)}</strong>
              <span>
                {estado} · <VientoIcono /> {viento(clima.ahora.viento_kmh)}
              </span>
            </div>
          </section>

          {!enGps && geolocalizacion && (
            <button type="button" className="hoja-clima__gps" onClick={usarGps} disabled={buscando}>
              <UbicacionIcono />
              {buscando ? 'Buscando tu ubicación…' : 'Usar mi ubicación'}
            </button>
          )}
          {nota && <p className="hoja-clima__nota">{nota}</p>}

          {mareas && <MareaAhora mareas={mareas} ahora={ahora} />}

          {clima.dias.map((dia) => (
            <DiaDeClima
              key={dia.fecha}
              dia={dia}
              clima={clima}
              ahora={ahora}
              mareas={mareas ? mareasDelDia(mareas.eventos, dia.fecha) : []}
            />
          ))}

          <Reglas clima={clima} />

          <footer className="hoja-clima__pie">
            <span>Actualizado {haceCuanto(clima.actualizado, ahora)}</span>
            <span>
              Pronóstico de{' '}
              {enlaceSeguro(clima.fuente.url) ? (
                <a href={enlaceSeguro(clima.fuente.url)!} target="_blank" rel="noreferrer">
                  {clima.fuente.nombre}
                </a>
              ) : (
                clima.fuente.nombre
              )}{' '}
              ({clima.fuente.licencia})
            </span>
            {mareas && (
              <span>
                Mareas del{' '}
                {enlaceSeguro(mareas.fuente.url) ? (
                  <a href={enlaceSeguro(mareas.fuente.url)!} target="_blank" rel="noreferrer" title={mareas.fuente.descripcion}>
                    {mareas.fuente.nombre}
                  </a>
                ) : (
                  mareas.fuente.nombre
                )}
                . {mareas.aviso}
              </span>
            )}
          </footer>
        </div>
      </dialog>
    </>
  );
}

function MareaAhora({ mareas, ahora }: { mareas: Mareas; ahora: Date }) {
  const { tendencia, proxima } = estadoMarea(mareas.eventos, ahora);
  if (!tendencia && !proxima) return null;
  const lejos = distancia(mareas.distancia_km);

  return (
    <section className="marea-ahora" aria-label="Marea">
      <OlaIcono />
      <div>
        <strong>{tendencia ? `Marea ${tendencia}` : 'Marea'}</strong>
        {proxima && (
          <span>
            {TIPOS_MAREA[proxima.tipo] ?? proxima.tipo} a las {hora(proxima.instante)} ({altura(proxima.altura_m)})
          </span>
        )}
        <span className="marea-ahora__puerto">
          Puerto de {mareas.puerto.nombre}
          {lejos && `, ${lejos}`}
        </span>
      </div>
    </section>
  );
}

function MareasDelDia({ eventos }: { eventos: EventoMarea[] }) {
  return (
    <div className="mareas-dia">
      <h4>Mareas</h4>
      <ul>
        {eventos.map((evento) => (
          <li key={evento.instante}>
            {evento.tipo === 'pleamar' ? <SubeIcono /> : <BajaIcono />}
            <span>{TIPOS_MAREA[evento.tipo] ?? evento.tipo}</span>
            <time dateTime={evento.instante}>{hora(evento.instante)}</time>
            <span className="mareas-dia__altura">{altura(evento.altura_m)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DiaDeClima({
  dia,
  clima,
  ahora,
  mareas,
}: {
  dia: DiaClima;
  clima: Clima;
  ahora: Date;
  mareas: EventoMarea[];
}) {
  const sol = solDelDia(dia.fecha, clima.ubicacion.lat, clima.ubicacion.lng);
  const { nivel, texto, motivos } = dia.veredicto;

  return (
    <section className="dia-clima">
      <header className="dia-clima__cabecera">
        <h3>{nombreDelDia(dia.fecha, ahora)}</h3>
        {sol.amanecer && sol.atardecer && (
          <p className="dia-clima__sol">
            <span title="Amanecer">
              <AmanecerIcono /> <span className="sr-only">Amanecer</span> {hora(sol.amanecer)}
            </span>
            <span title="Atardecer">
              <AtardecerIcono /> <span className="sr-only">Atardecer</span> {hora(sol.atardecer)}
            </span>
          </p>
        )}
      </header>

      <div className={`veredicto veredicto--${nivel}`}>
        <span className="veredicto__punto" aria-hidden="true" />
        <div>
          <strong>
            <span className="sr-only">{NIVELES[nivel] ?? nivel}: </span>
            {texto}
          </strong>
          {motivos.length > 0 && <span className="veredicto__motivos">{motivos.join(' · ')}</span>}
        </div>
      </div>

      <ol className="bloques-clima">
        {dia.bloques.map((bloque) => (
          <Bloque key={bloque.franja} bloque={bloque} />
        ))}
      </ol>

      {mareas.length > 0 && <MareasDelDia eventos={mareas} />}
    </section>
  );
}

function Bloque({ bloque }: { bloque: BloqueClima }) {
  const temp =
    Math.round(bloque.temp_min_c) === Math.round(bloque.temp_max_c)
      ? temperatura(bloque.temp_max_c)
      : `${temperatura(bloque.temp_min_c)} / ${temperatura(bloque.temp_max_c)}`;

  return (
    <li className="bloque-clima">
      <p className="bloque-clima__franja">
        {FRANJAS[bloque.franja] ?? bloque.franja}
        <span>{rangoHoras(bloque.desde, bloque.hasta)}</span>
      </p>
      <IconoClima
        tipo={iconoDeEstado(bloque.estado, bloque.franja === 'noche')}
        className="bloque-clima__icono"
        aria-label={etiquetaDeEstado(bloque.estado)}
        aria-hidden={false}
        role="img"
      />
      <p className="bloque-clima__temp">{temp}</p>
      <ul className="bloque-clima__datos">
        <li>
          <GotaIcono />
          {lluvia(bloque.lluvia_mm)}
          {bloque.prob_lluvia !== null && ` (${bloque.prob_lluvia} %)`}
        </li>
        <li>
          <VientoIcono />
          {viento(bloque.viento_kmh)}
          {bloque.rafagas_kmh !== null && `, ráfagas ${viento(bloque.rafagas_kmh)}`}
        </li>
      </ul>
    </li>
  );
}

function Reglas({ clima }: { clima: Clima }) {
  const bloques = clima.dias.flatMap((dia) => dia.bloques);
  const sinRafagas = bloques.length > 0 && bloques.every((b) => b.rafagas_kmh === null && b.prob_lluvia === null);
  const ordenadas = [...clima.reglas].sort(
    (a, b) => Number(b.nivel === 'rojo') - Number(a.nivel === 'rojo'),
  );

  return (
    <details className="hoja-clima__reglas">
      <summary>¿Cómo decidimos el veredicto?</summary>
      <p>
        Miramos la mañana y la tarde (la noche solo cuando es lo único que queda del día). Basta una
        condición para cambiar de color.
      </p>
      <ul>
        {ordenadas.map((regla) => (
          <li key={`${regla.nivel}-${regla.condicion}`}>
            <span className={`veredicto__punto veredicto__punto--${regla.nivel}`} aria-hidden="true" />
            <span className="sr-only">{NIVELES[regla.nivel] ?? regla.nivel}: </span>
            {regla.condicion}
          </li>
        ))}
        <li>
          <span className="veredicto__punto veredicto__punto--verde" aria-hidden="true" />
          <span className="sr-only">Verde: </span>
          Ninguna de las anteriores
        </li>
      </ul>
      {sinRafagas && (
        <p className="hoja-clima__nota">
          Para Chiloé el proveedor no publica ráfagas ni probabilidad de lluvia; esas reglas se
          aplican solo cuando hay dato.
        </p>
      )}
    </details>
  );
}
