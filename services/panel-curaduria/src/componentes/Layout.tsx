import type { ComponentType, ReactNode, SVGProps } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useSesion } from '../auth/sesion';
import type { RolUsuario } from '../api/tipos';
import {
  BandejaIcono,
  CamaraIcono,
  HojaIcono,
  LibroIcono,
  PersonasIcono,
  SalirIcono,
} from './IconosPanel';

interface Enlace {
  a: string;
  texto: string;
  Icono: ComponentType<SVGProps<SVGSVGElement>>;
}

const ROLES_VISIBLES: Partial<Record<RolUsuario, string>> = {
  admin: 'Administración',
  moderator: 'Moderación',
};

export function Layout({ children }: { children: ReactNode }) {
  const { usuario, esGlobal, salir } = useSesion();

  const enlaces: Enlace[] = [
    { a: '/especies', texto: 'Especies', Icono: LibroIcono },
    { a: '/avistamientos', texto: 'Avistamientos', Icono: CamaraIcono },
    // La bandeja de postulaciones solo la resuelve un admin: mostrarla a
    // un curador sería ofrecerle una pantalla que devuelve 403.
    ...(usuario?.role === 'admin'
      ? [{ a: '/postulaciones', texto: 'Postulaciones', Icono: BandejaIcono }]
      : []),
    // Igual que postulaciones: el listado de usuarios lo responde la API
    // solo a un admin.
    ...(usuario?.role === 'admin'
      ? [{ a: '/usuarios', texto: 'Usuarios', Icono: PersonasIcono }]
      : []),
  ];

  const iniciales = (usuario?.name || usuario?.email || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('');

  return (
    <div className="panel">
      <aside className="lateral">
        <Link to="/especies" className="lateral__marca" aria-label="Curaduría · inicio">
          <span className="lateral__sello">
            <HojaIcono />
          </span>
          <span className="lateral__marca-texto">
            <span className="lateral__nombre">
              Chiloé <em>Silvestre</em>
            </span>
            <span className="lateral__rol">Curaduría editorial</span>
          </span>
        </Link>

        <nav className="lateral__nav" aria-label="Secciones del panel">
          <p className="lateral__titulo">Trabajo editorial</p>
          {enlaces.map(({ a, texto, Icono }) => (
            <NavLink
              key={a}
              to={a}
              className={({ isActive }) => (isActive ? 'es-activo' : '')}
            >
              <Icono />
              <span>{texto}</span>
            </NavLink>
          ))}
        </nav>

        <div className="lateral__pie">
          <div className="lateral__cuenta">
            <span className="lateral__avatar" aria-hidden="true">
              {iniciales}
            </span>
            <div className="lateral__identidad">
              <strong>{usuario?.name || 'Cuenta'}</strong>
              {/* Sin rol global se llega al panel por curaduría de categorías
                  (ADR #14): esa persona es curadora, no "una cuenta". */}
              <span>
                {esGlobal && usuario?.role
                  ? `${ROLES_VISIBLES[usuario.role]} · acceso global`
                  : 'Curaduría por categoría'}
              </span>
            </div>
          </div>
          <button type="button" className="lateral__salir" onClick={salir}>
            <SalirIcono />
            Salir
          </button>
        </div>
      </aside>

      <main className="panel__contenido">{children}</main>
    </div>
  );
}
