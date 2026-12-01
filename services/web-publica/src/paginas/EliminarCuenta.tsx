import { Link } from 'react-router-dom';
import { PaginaLegal } from '../componentes/PaginaLegal';
import { PLAZO_RESPUESTA_DIAS, RESPONSABLE } from '../datos/responsable';

// Play Store exige una URL pública donde pedir el borrado sin reinstalar la
// app. Lo que se borra y lo que queda es el ADR #31; debe coincidir con
// mobile/src/screens/EliminarCuentaScreen.tsx.
export function EliminarCuenta() {
  const asunto = encodeURIComponent('Eliminar mi cuenta de Chiloé Silvestre');

  return (
    <PaginaLegal ceja="Chiloé Silvestre" titulo="Eliminar tu cuenta">
      <p>
        Puedes eliminar tu cuenta de la app Chiloé Silvestre y sus datos cuando quieras.
        Hay dos formas.
      </p>

      <h2>Desde la app (inmediato)</h2>
      <ol>
        <li>Abre la app e inicia sesión.</li>
        <li>
          Ve a <strong>Mi perfil</strong> y toca <strong>Eliminar mi cuenta</strong>, bajo
          «Cerrar sesión».
        </li>
        <li>Confirma que entiendes que no se puede deshacer y toca el botón.</li>
      </ol>
      <p>El borrado ocurre en ese momento.</p>

      <h2>Por correo (si ya no tienes la app)</h2>
      <p>
        Escribe a{' '}
        <a href={`mailto:${RESPONSABLE.correo}?subject=${asunto}`}>{RESPONSABLE.correo}</a>{' '}
        <strong>desde el correo con que creaste la cuenta</strong>, con el asunto
        «Eliminar mi cuenta de Chiloé Silvestre». Así comprobamos que la cuenta es tuya.
        La eliminamos en un plazo máximo de {PLAZO_RESPUESTA_DIAS} días y te confirmamos
        por correo.
      </p>

      <h2>Qué se borra</h2>
      <ul>
        <li>Tu cuenta: correo, nombre, contraseña, foto de perfil, biografía y profesión.</li>
        <li>Tus encuentros privados y los que la curaduría rechazó, con sus fotos.</li>
        <li>Tus postulaciones a curador, tus insignias y tus permisos de curaduría.</li>
        <li>Tus sesiones abiertas en cualquier teléfono.</li>
      </ul>

      <h2>Qué se conserva, sin tu nombre</h2>
      <ul>
        <li>
          Los encuentros que compartiste con la comunidad, con su foto, especie, fecha y
          ubicación. Dejan de estar asociados a ti y nadie puede saber que fueron tuyos.
          Se conservan porque forman parte del registro de la biodiversidad de Chiloé.
        </li>
        <li>Las identificaciones que propusiste en encuentros de otras personas.</li>
      </ul>
      <p>
        Si quieres que un encuentro compartido desaparezca también, vuélvelo privado en
        la app antes de eliminar la cuenta, o indícalo en tu correo.
      </p>

      <h2>Borrar algunos datos sin eliminar la cuenta</h2>
      <p>
        Puedes editar o vaciar tu perfil y volver privado un encuentro desde la app. Para
        borrar algo concreto, escríbenos a{' '}
        <a href={`mailto:${RESPONSABLE.correo}`}>{RESPONSABLE.correo}</a>.
      </p>

      <p className="legal__vigencia">
        Más detalle en la <Link to="/privacidad">política de privacidad</Link>.
      </p>
    </PaginaLegal>
  );
}
