import type { CreditoFoto as Credito } from '../api/tipos';
import { enlaceSeguro, licenciaDe } from '../datos/fotos';
import { EnlaceExternoIcono } from './Iconos';

interface Props {
  credito: Credito;
  className?: string;
}

// CC BY y CC BY-SA obligan a citar autor y licencia junto a la foto (ADR #28):
// guardarlos sin mostrarlos no cumple la licencia.
export function CreditoFoto({ credito, className = '' }: Props) {
  const licencia = credito.licencia ? licenciaDe(credito.licencia) : null;
  const origen = enlaceSeguro(credito.url_origen);

  return (
    <p className={`credito-foto ${className}`}>
      {credito.autor && <span>© {credito.autor}</span>}
      {licencia &&
        (licencia.url ? (
          <a href={licencia.url} target="_blank" rel="noreferrer">
            {licencia.nombre}
          </a>
        ) : (
          <span>{licencia.nombre}</span>
        ))}
      {origen && (
        <a href={origen} target="_blank" rel="noreferrer">
          Ver origen <EnlaceExternoIcono />
        </a>
      )}
    </p>
  );
}
