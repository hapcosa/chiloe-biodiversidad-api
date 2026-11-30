import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useSesion } from '../auth/sesion';
import { cargarGoogleIdentity, googleClientId } from '../auth/google';
import { Aviso } from '../componentes/Aviso';
import { HojaIcono } from '../componentes/IconosPanel';

export function Login() {
  const { usuario, entrar, entrarConGoogle } = useSesion();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [googleListo, setGoogleListo] = useState(false);
  const contenedorGoogle = useRef<HTMLDivElement | null>(null);

  // El callback de Google vive fuera de React: se guarda en una ref para que el
  // botón se dibuje una sola vez y aun así vea el estado actual.
  const alRecibirCredencial = useRef<(credential: string) => void>(() => {});
  alRecibirCredencial.current = (credential: string) => {
    setError(null);
    setEnviando(true);
    entrarConGoogle(credential)
      .catch((fallo: unknown) => {
        setError(fallo instanceof Error ? fallo.message : 'No se pudo entrar con Google');
      })
      .finally(() => setEnviando(false));
  };

  const montarBoton = useCallback(() => {
    let vigente = true;
    cargarGoogleIdentity()
      .then((id) => {
        if (!vigente || !contenedorGoogle.current) return;
        id.initialize({
          client_id: googleClientId,
          callback: (respuesta) => {
            if (respuesta.credential) alRecibirCredencial.current(respuesta.credential);
          },
          cancel_on_tap_outside: true,
        });
        id.renderButton(contenedorGoogle.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          locale: 'es',
        });
        setGoogleListo(true);
      })
      .catch(() => {
        // Que Google no cargue no debe romper el formulario de correo y clave.
        if (vigente) setGoogleListo(false);
      });
    return () => {
      vigente = false;
    };
  }, []);

  useEffect(montarBoton, [montarBoton]);

  if (usuario) return <Navigate to="/especies" replace />;

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await entrar(email, password);
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo iniciar sesión');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="acceso">
      <aside className="acceso__portada">
        <div className="acceso__portada-texto">
          <span className="acceso__sello">
            <HojaIcono />
          </span>
          <p className="acceso__ceja">Archipiélago de Chiloé · Chile</p>
          <h2>
            La biodiversidad se cuida
            <br />
            <em>escribiéndola</em>
          </h2>
          <p className="acceso__entrada">
            Cada ficha publicada es una forma de mirar el bosque, la turbera y el
            mar con más atención. Este panel es donde ese trabajo se ordena.
          </p>
          <span className="acceso__pie-portada">Cinco reinos · un territorio</span>
        </div>
      </aside>

      <main className="acceso__area">
        <div className="acceso__caja">
          <p className="ceja">
            <span className="ceja__linea" />
            Panel de curaduría
          </p>
          <h1>Entrar al panel</h1>
          <p className="ayuda">
            Usa la misma cuenta con la que entras a la app móvil. Solo las cuentas
            con permisos de curaduría pueden publicar fichas.
          </p>

          <div className="login-google" ref={contenedorGoogle} />
          {!googleListo && (
            <p className="ayuda ayuda--google">
              Si entraste a la app con Google, usa ese mismo botón aquí.
            </p>
          )}

          <div className="login-separador">
            <span>o con correo</span>
          </div>

          <form onSubmit={enviar}>
            <label>
              Correo
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                placeholder="nombre@correo.cl"
                required
              />
            </label>

            <label>
              Contraseña
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Tu contraseña"
                required
              />
            </label>

            {error && <Aviso tono="error">{error}</Aviso>}

            <button type="submit" className="boton-principal" disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <p className="acceso__nota">
            Acceso restringido al equipo editorial. Si necesitas permisos, pide una
            postulación a curaduría desde la app.
          </p>
        </div>
      </main>
    </div>
  );
}
