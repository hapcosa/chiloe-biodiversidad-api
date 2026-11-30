import { Link } from 'react-router-dom';
import { Cabecera } from '../componentes/Cabecera';
import { FlechaIcono } from '../componentes/Iconos';
import { Pie } from '../componentes/Pie';

export function NoEncontrada() {
  return (
    <>
      <Cabecera />
      <main className="pagina-404">
        <div className="contenedor pagina-404__interior">
          <p className="ceja">
            <span className="ceja__linea" />
            Error 404
          </p>
          <h1>
            Este sendero
            <br />
            <em>no lleva a ninguna parte</em>
          </h1>
          <p>
            La página que buscas no existe o cambió de lugar. Vuelve al catálogo y sigue
            explorando el archipiélago.
          </p>
          <Link to="/especies" className="btn btn--oscuro">
            Volver al catálogo <FlechaIcono />
          </Link>
        </div>
      </main>
      <Pie />
    </>
  );
}
