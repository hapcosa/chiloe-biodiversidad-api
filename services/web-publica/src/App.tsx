import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Catalogo } from './paginas/Catalogo';
import { Encuentros } from './paginas/Encuentros';
import { FichaEncuentro } from './paginas/FichaEncuentro';
import { FichaEspecie } from './paginas/FichaEspecie';
import { Guardados } from './paginas/Guardados';
import { Inicio } from './paginas/Inicio';
import { NoEncontrada } from './paginas/NoEncontrada';

function AlCambiarRuta() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

export function App() {
  return (
    <>
      <AlCambiarRuta />
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/especies" element={<Catalogo />} />
        <Route path="/especies/:id" element={<FichaEspecie />} />
        <Route path="/encuentros" element={<Encuentros />} />
        <Route path="/encuentros/:id" element={<FichaEncuentro />} />
        <Route path="/guardados" element={<Guardados />} />
        <Route path="*" element={<NoEncontrada />} />
      </Routes>
    </>
  );
}
