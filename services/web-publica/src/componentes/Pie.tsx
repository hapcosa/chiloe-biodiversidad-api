import { Link } from 'react-router-dom';
import { Marca } from './Cabecera';

export function Pie() {
  return (
    <footer className="pie" id="fuentes">
      <div className="contenedor pie__grilla">
        <div className="pie__marca">
          <Marca claro />
          <p>
            Un catálogo divulgativo de la biodiversidad del archipiélago de Chiloé,
            organizado en los cinco reinos de la vida.
          </p>
          <p className="pie__nota">
            Fichas de referencia: no reemplazan una publicación científica.
          </p>
        </div>

        <div className="pie__columna">
          <h3>Explorar</h3>
          <Link to="/especies">Catálogo de especies</Link>
          <Link to="/encuentros">Encuentros</Link>
          <Link to="/guardados">Mis guardados</Link>
          <a href="/#territorio">Territorio</a>
        </div>

        <div className="pie__columna">
          <h3>Fuentes</h3>
          <a href="https://www.iucnredlist.org" target="_blank" rel="noreferrer">
            Lista Roja de la UICN
          </a>
          <a
            href="https://mma.gob.cl/biodiversidad/"
            target="_blank"
            rel="noreferrer"
          >
            Ministerio del Medio Ambiente
          </a>
          <a href="https://www.inaturalist.org" target="_blank" rel="noreferrer">
            iNaturalist
          </a>
          <a href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">
            Wikimedia Commons
          </a>
        </div>
      </div>

      <div className="contenedor pie__abajo">
        <span>
          Chiloé Silvestre · <Link to="/privacidad">Privacidad</Link> ·{' '}
          <Link to="/eliminar-cuenta">Eliminar mi cuenta</Link>
        </span>
        <span>Fotografías de sus autores, con la licencia indicada en cada ficha.</span>
      </div>
    </footer>
  );
}
