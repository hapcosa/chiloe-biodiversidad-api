import type { ReactNode } from 'react';
import { BuscarIcono } from './Iconos';

export function Cargando({ texto = 'Armando el catálogo…' }: { texto?: string }) {
  return (
    <div className="cargando" role="status" aria-live="polite">
      <span className="cargando__aro" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}

export function Esqueletos({ cantidad = 8 }: { cantidad?: number }) {
  return (
    <div className="grilla grilla--especies" aria-hidden="true">
      {Array.from({ length: cantidad }, (_, indice) => (
        <div className="esqueleto" key={indice}>
          <div className="esqueleto__media" />
          <div className="esqueleto__linea esqueleto__linea--corta" />
          <div className="esqueleto__linea" />
        </div>
      ))}
    </div>
  );
}

export function Vacio({
  titulo,
  texto,
  accion,
}: {
  titulo: string;
  texto: string;
  accion?: ReactNode;
}) {
  return (
    <div className="vacio">
      <span className="vacio__icono">
        <BuscarIcono />
      </span>
      <h3>{titulo}</h3>
      <p>{texto}</p>
      {accion}
    </div>
  );
}
