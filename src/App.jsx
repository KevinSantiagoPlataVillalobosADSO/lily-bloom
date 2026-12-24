import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Drawer } from './components/Drawer';
import { visiblePieces } from './content/collection';
import { readKey } from './content/secretSong';
import SongView from './views/SongView';

// three.js solo se descarga al abrir la flor o el librito.
const VIEWS = {
  flor: lazy(() => import('./views/BloomView')),
  poemas: lazy(() => import('./views/PoemsView')),
  cancion: SongView,
};

// `#flor` o, con la clave del secreto detrás, `#flor-CLAVE`.
const pieceFromHash = () => {
  const [id] = window.location.hash.slice(1).split('-');
  const pieces = visiblePieces();
  return pieces.some((piece) => piece.id === id) ? id : pieces[0].id;
};

/** Barra superior, menú lateral y la pieza abierta. */
export default function App() {
  const [current, setCurrent] = useState(pieceFromHash);
  const [secret, setSecret] = useState(readKey);
  const [menuOpen, setMenuOpen] = useState(false);
  const burger = useRef(null);

  const pieces = visiblePieces();
  const index = pieces.findIndex((piece) => piece.id === current);
  const View = VIEWS[current];

  useEffect(() => {
    const onHash = () => {
      setCurrent(pieceFromHash());
      setSecret(readKey());
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    burger.current?.focus({ preventScroll: true });
  }, []);

  // El hash manda: así funcionan el botón Atrás del móvil y los enlaces.
  const go = (id) => {
    window.location.hash = id;
    closeMenu();
  };

  return (
    <>
      <main key={`${current} ${secret}`} className="view">
        <Suspense fallback={null}>
          <View />
        </Suspense>
      </main>

      <header className="bar" data-menu={menuOpen || undefined}>
        <button
          ref={burger}
          type="button"
          className="bar__button burger"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuOpen}
          aria-controls="menu"
          onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
        >
          <i />
          <i />
          <i />
        </button>
        <p className="bar__title">{pieces[index].name}</p>
        <button
          type="button"
          className="bar__button"
          aria-label="Pieza anterior"
          disabled={index === 0}
          onClick={() => go(pieces[index - 1].id)}
        >
          ‹
        </button>
        <span className="bar__count" aria-hidden="true">
          {index + 1}/{pieces.length}
        </span>
        <button
          type="button"
          className="bar__button"
          aria-label="Pieza siguiente"
          disabled={index === pieces.length - 1}
          onClick={() => go(pieces[index + 1].id)}
        >
          ›
        </button>
      </header>

      <Drawer pieces={pieces} open={menuOpen} current={current} onSelect={go} onClose={closeMenu} />
    </>
  );
}
