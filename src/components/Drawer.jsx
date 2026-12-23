import { useEffect, useRef } from 'react';
import { PIECES } from '../content/collection';

/** Menú lateral con las piezas de la colección. */
export function Drawer({ open, current, onSelect, onClose }) {
  const panel = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    panel.current.querySelector('[aria-current]')?.focus({ preventScroll: true });
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      <div className="backdrop" data-open={open || undefined} onClick={onClose} />
      <aside ref={panel} id="menu" className="drawer" data-open={open || undefined} inert={!open}>
        <p className="drawer__brand">Para Vale</p>
        <nav aria-label="Colección">
          {PIECES.map((piece, i) => (
            <button
              key={piece.id}
              type="button"
              className="drawer__item"
              aria-current={piece.id === current ? 'page' : undefined}
              onClick={() => onSelect(piece.id)}
            >
              <span>
                {piece.name}
                <small>{piece.note}</small>
              </span>
              <b aria-hidden="true">{String(i + 1).padStart(2, '0')}</b>
            </button>
          ))}
        </nav>
      </aside>
    </>
  );
}
