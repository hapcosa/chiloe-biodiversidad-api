import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Especie, Reino } from '../api/tipos';
import { fotoDeEspecie } from '../datos/fotos';

const CLAVE = 'chiloe.guardados.v1';
const MAXIMO = 60;

export interface EspecieGuardada {
  id: number;
  nombre_comun: string;
  nombre_cientifico: string;
  reino: Reino;
  foto: string | null;
  guardada_en: string;
}

interface GuardadosContexto {
  guardadas: EspecieGuardada[];
  esGuardada: (id: number) => boolean;
  alternar: (especie: Especie) => void;
  quitar: (id: number) => void;
}

const Contexto = createContext<GuardadosContexto | null>(null);

function leer(): EspecieGuardada[] {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return [];
    const valor: unknown = JSON.parse(crudo);
    if (!Array.isArray(valor)) return [];
    return valor.filter(
      (item): item is EspecieGuardada =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as EspecieGuardada).id === 'number' &&
        typeof (item as EspecieGuardada).nombre_comun === 'string',
    );
  } catch {
    return [];
  }
}

export function ProveedorGuardados({ children }: { children: ReactNode }) {
  const [guardadas, setGuardadas] = useState<EspecieGuardada[]>(leer);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(guardadas));
    } catch {
      // El almacenamiento puede estar lleno o bloqueado: la sesión sigue
      // funcionando en memoria, solo no persiste.
    }
  }, [guardadas]);

  const alternar = useCallback((especie: Especie) => {
    setGuardadas((actuales) => {
      if (actuales.some((item) => item.id === especie.id)) {
        return actuales.filter((item) => item.id !== especie.id);
      }
      const foto = fotoDeEspecie(especie)?.url ?? null;
      return [
        {
          id: especie.id,
          nombre_comun: especie.nombre_comun,
          nombre_cientifico: especie.nombre_cientifico,
          reino: especie.reino,
          foto,
          guardada_en: new Date().toISOString(),
        },
        ...actuales,
      ].slice(0, MAXIMO);
    });
  }, []);

  const quitar = useCallback((id: number) => {
    setGuardadas((actuales) => actuales.filter((item) => item.id !== id));
  }, []);

  const valor = useMemo<GuardadosContexto>(
    () => ({
      guardadas,
      esGuardada: (id) => guardadas.some((item) => item.id === id),
      alternar,
      quitar,
    }),
    [guardadas, alternar, quitar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useGuardados(): GuardadosContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('useGuardados debe usarse dentro de ProveedorGuardados');
  return contexto;
}
