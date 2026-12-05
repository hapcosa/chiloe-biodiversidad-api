import { Link } from 'react-router-dom';
import { PaginaLegal } from '../componentes/PaginaLegal';
import { PLAZO_RESPUESTA_DIAS, POLITICA_VIGENTE_DESDE, RESPONSABLE } from '../datos/responsable';

// Debe describir lo que el sistema hace de verdad. Si cambia qué se recoge,
// quién lo ve o qué se borra (ADR #31), se actualiza aquí, en la pantalla de
// eliminación de la app y en el formulario "Seguridad de los datos" de Play.
export function Privacidad() {
  return (
    <PaginaLegal ceja="Chiloé Silvestre" titulo="Política de privacidad">
      <p className="legal__vigencia">Vigente desde el {POLITICA_VIGENTE_DESDE}.</p>

      <p>
        Chiloé Silvestre es un proyecto sin fines de lucro de divulgación sobre la
        biodiversidad del archipiélago de Chiloé. Esta política explica qué datos
        recoge la app Android y este portal, para qué, quién los ve y cómo puedes
        borrarlos. No vendemos datos, no mostramos publicidad y no usamos servicios de
        analítica ni de rastreo.
      </p>

      <h2>Responsable</h2>
      <p>
        El responsable del tratamiento de los datos es {RESPONSABLE.nombre}. Para
        cualquier consulta o solicitud sobre tus datos escribe a{' '}
        <a href={`mailto:${RESPONSABLE.correo}`}>{RESPONSABLE.correo}</a>.
      </p>

      <h2>Qué datos recogemos</h2>
      <h3>Tu cuenta</h3>
      <ul>
        <li>
          Correo electrónico y nombre. Si entras con Google, Google nos entrega además tu
          foto de perfil; no recibimos tu contraseña de Google.
        </li>
        <li>
          Si creas la cuenta con correo y contraseña, guardamos la contraseña cifrada con
          un algoritmo de hash (bcrypt), nunca en texto legible.
        </li>
        <li>Lo que decidas agregar a tu perfil: foto, biografía y profesión.</li>
      </ul>

      <h3>Tus encuentros</h3>
      <p>
        Un encuentro es el registro de un ser vivo que observaste. Incluye la foto que
        tomas con la app, la ubicación (coordenadas GPS y su precisión), la fecha y hora,
        y lo que escribas sobre él: la especie que sugieres y una descripción. La app
        pide permiso de ubicación y de cámara solo para esto, y solo mientras la usas.
      </p>

      <h3>Tu participación</h3>
      <p>
        Las identificaciones que propones en encuentros de otras personas, tus insignias
        y, si postulas a curador, tu postulación.
      </p>

      <h3>El clima y las mareas en el portal</h3>
      <p>
        El portal muestra el pronóstico y las mareas de Castro. Solo si tocas «Usar mi
        ubicación» (o ya diste ese permiso antes) tu navegador lee tu ubicación, la
        redondea a alrededor de un kilómetro y la envía a nuestro servidor. Para el clima,
        el servidor la lleva a una cuadrícula de unos cinco kilómetros antes de consultar a
        MET Norway, que nunca recibe tu ubicación; para las mareas solo se usa para elegir
        el puerto más cercano en nuestras propias tablas. No la asociamos a ninguna cuenta; como cualquier visita, la consulta
        redondeada queda en los registros técnicos del servidor.
      </p>

      <h3>Lo que no recogemos</h3>
      <p>
        No leemos tus contactos, tus otras fotos ni tus archivos. No seguimos tu ubicación
        en segundo plano. El portal web no tiene cuentas: lo que guardas en «Mis
        guardados» queda solo en tu navegador.
      </p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Para identificarte al iniciar sesión y mantener tu sesión abierta.</li>
        <li>
          Para construir un registro abierto de la biodiversidad de Chiloé con los
          encuentros que la comunidad decide compartir.
        </li>
        <li>Para que la curaduría revise los encuentros y valide las identificaciones.</li>
      </ul>
      <p>No usamos tus datos para publicidad ni para crear perfiles comerciales.</p>

      <h2>Quién ve tus datos</h2>
      <ul>
        <li>
          <strong>Encuentros privados:</strong> solo tú.
        </li>
        <li>
          <strong>Encuentros compartidos:</strong> primero los revisa la curaduría. Si se
          aprueban, cualquier persona puede ver en la app y en este portal la foto, la
          especie, la fecha y la ubicación.
        </li>
        <li>
          <strong>Crédito de la foto:</strong> junto a cada foto compartida se muestra su
          autor y la licencia que elegiste al compartirla. Tu nombre aparece solo si
          activaste tu perfil público; si no, el crédito dice «Persona de la comunidad».
          Tu correo nunca se publica.
        </li>
        <li>
          <strong>Especies amenazadas:</strong> en los encuentros de especies sensibles, la
          ubicación pública se difumina a una cuadrícula de alrededor de un kilómetro,
          para no exponerlas a la extracción.
        </li>
        <li>
          <strong>Tu correo:</strong> no se muestra a otras personas usuarias.
        </li>
      </ul>

      <h2>Servicios de terceros</h2>
      <ul>
        <li>
          <strong>Google</strong>, si inicias sesión con tu cuenta de Google y para
          mostrar los mapas de la app (Google Maps). Se rige por la{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
            política de privacidad de Google
          </a>
          .
        </li>
        <li>
          <strong>Cloudflare</strong>, que transporta el tráfico entre la app y nuestro
          servidor.
        </li>
      </ul>
      <p>
        Los datos se guardan en un servidor administrado por el responsable. Toda la
        comunicación viaja cifrada (HTTPS).
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Mientras tengas la cuenta. Al eliminarla se borra lo que se describe en{' '}
        <Link to="/eliminar-cuenta">Eliminar tu cuenta</Link>: tu cuenta, tus encuentros
        privados y rechazados con sus fotos, tus postulaciones e insignias. Los encuentros
        que compartiste con la comunidad se conservan sin ningún vínculo contigo, porque
        forman parte del registro de la biodiversidad del archipiélago.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Conforme a la legislación chilena de protección de datos personales, puedes pedir
        acceso a tus datos, que los corrijamos, que los borremos, oponerte a su
        tratamiento o recibir una copia. Gran parte puedes hacerla tú mismo desde la app:
        editar tu perfil, volver privado un encuentro o eliminar la cuenta. Para lo
        demás, escribe a{' '}
        <a href={`mailto:${RESPONSABLE.correo}`}>{RESPONSABLE.correo}</a> desde el correo
        de tu cuenta; respondemos en un plazo máximo de {PLAZO_RESPUESTA_DIAS} días.
      </p>

      <h2>Menores de edad</h2>
      <p>
        Si tienes menos de 14 años, necesitas la autorización de tu madre, padre o tutor
        para crear una cuenta. Si eres tutor y crees que un menor a tu cargo creó una
        cuenta sin autorización, escríbenos y la eliminaremos.
      </p>

      <h2>Cambios a esta política</h2>
      <p>
        Si cambiamos qué datos recogemos o cómo los usamos, actualizaremos esta página y
        su fecha de vigencia antes de que el cambio aplique.
      </p>
    </PaginaLegal>
  );
}
