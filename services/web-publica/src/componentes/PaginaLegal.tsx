import type { ReactNode } from 'react';
import { Cabecera } from './Cabecera';
import { Pie } from './Pie';

interface PaginaLegalProps {
  ceja: string;
  titulo: string;
  children: ReactNode;
}

export function PaginaLegal({ ceja, titulo, children }: PaginaLegalProps) {
  return (
    <>
      <Cabecera />
      <main className="legal">
        <div className="contenedor legal__interior">
          <p className="ceja">
            <span className="ceja__linea" />
            {ceja}
          </p>
          <h1>{titulo}</h1>
          {children}
        </div>
      </main>
      <Pie />
    </>
  );
}
