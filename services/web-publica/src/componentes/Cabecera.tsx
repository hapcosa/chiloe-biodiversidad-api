import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useGuardados } from '../contexto/Guardados';
import { CerrarIcono, FlechaIcono, HojaIcono, MenuIcono } from './Iconos';
import { WidgetClima } from './WidgetClima';

export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <Link to="/" className={`marca ${claro ? 'marca--clara' : ''}`} aria-label="Chiloé Silvestre, inicio">
      <span className="marca__sello">
        <HojaIcono />
      </span>
      <span className="marca__texto">
        Chiloé
        <em>Silvestre</em>
      </span>
    </Link>
  );
}

const enlaces = [
  { a: '/especies', texto: 'Especies' },
  { a: '/encuentros', texto: 'Encuentros' },
  { a: '/guardados', texto: 'Guardados' },
];

export function Cabecera({ sobreHero = false, clima = false }: { sobreHero?: boolean; clima?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const { pathname } = useLocation();
  const { guardadas } = useGuardados();

  useEffect(() => {
    setAbierta(false);
  }, [pathname]);

  return (
    <header className={`cabecera ${sobreHero ? 'cabecera--hero' : 'cabecera--solida'} ${abierta ? 'menu-abierto' : ''}`}>
      <div className="contenedor cabecera__fila">
        <Marca claro={sobreHero} />

        <nav className="cabecera__nav" aria-label="Navegación principal">
          {enlaces.map((enlace) => (
            <NavLink
              key={enlace.a}
              to={enlace.a}
              className={({ isActive }) => (isActive ? 'es-activo' : '')}
            >
              {enlace.texto}
              {enlace.a === '/guardados' && guardadas.length > 0 && (
                <span className="cabecera__cuenta">{guardadas.length}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {clima && <WidgetClima claro={sobreHero} />}

        <Link to="/especies" className={`btn ${sobreHero ? 'btn--contorno' : 'btn--oscuro'} btn--pequeno cabecera__cta`}>
          Explorar <FlechaIcono />
        </Link>

        <button
          type="button"
          className="cabecera__menu"
          onClick={() => setAbierta((valor) => !valor)}
          aria-expanded={abierta}
          aria-label={abierta ? 'Cerrar menú' : 'Abrir menú'}
        >
          {abierta ? <CerrarIcono /> : <MenuIcono />}
        </button>
      </div>

      {abierta && (
        <nav className="cabecera__movil" aria-label="Navegación móvil">
          {enlaces.map((enlace) => (
            <NavLink
              key={enlace.a}
              to={enlace.a}
              className={({ isActive }) => (isActive ? 'es-activo' : '')}
            >
              {enlace.texto}
              {enlace.a === '/guardados' && guardadas.length > 0 && (
                <span className="cabecera__cuenta">{guardadas.length}</span>
              )}
            </NavLink>
          ))}
          <a href="/#territorio">Territorio</a>
        </nav>
      )}
    </header>
  );
}
