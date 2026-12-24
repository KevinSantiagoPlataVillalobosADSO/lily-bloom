import { useRef, useState } from 'react';

const TRAVEL = 52; // px que se corre: lo que mide el «+» y su separación
const SLOP = 6; // px antes de considerar que es un arrastre y no un toque

/**
 * El botón de pausar y seguir. Al deslizarlo hacia la izquierda se encoge como
 * una puerta corrediza y deja ver, detrás, el «+» del secreto. Con teclado:
 * flechas izquierda y derecha.
 */
export function SlideButton({ label, playing, hint, onPress, onSecret }) {
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState(null); // px corridos mientras hay un dedo
  const grip = useRef(null);
  const slid = useRef(false);

  const down = (event) => {
    slid.current = false;
    if (!onSecret || event.button) return;
    grip.current = { x: event.clientX, from: open ? TRAVEL : 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event) => {
    if (!grip.current) return;
    const moved = grip.current.x - event.clientX;
    if (!slid.current && Math.abs(moved) < SLOP) return;
    slid.current = true;
    setDrag(Math.min(TRAVEL, Math.max(0, grip.current.from + moved)));
  };
  const release = () => {
    if (drag !== null) setOpen(open ? drag > TRAVEL * 0.6 : drag > TRAVEL * 0.4);
    grip.current = null;
    setDrag(null);
  };
  const press = (event) => {
    // Soltar un arrastre también dispara un clic; el del teclado trae detail 0.
    if (slid.current && event.detail) return;
    onPress();
  };
  const key = (event) => {
    if (onSecret && event.key === 'ArrowLeft') setOpen(true);
    if (event.key === 'ArrowRight') setOpen(false);
  };

  return (
    <div
      className="slide"
      data-open={open || undefined}
      data-drag={drag !== null || undefined}
      data-hint={(hint && onSecret && !open) || undefined}
      style={{ '--slid': `${drag ?? (open ? TRAVEL : 0)}px` }}
    >
      {onSecret && (
        <button
          type="button"
          className="slide__secret"
          aria-label="Abrir el secreto"
          inert={!open}
          onClick={() => {
            setOpen(false);
            onSecret();
          }}
        >
          +
        </button>
      )}
      <button
        type="button"
        className="tool slide__door"
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={press}
        onKeyDown={key}
      >
        <span>{label}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={playing ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M5 3l8 5-8 5z'} />
        </svg>
      </button>
    </div>
  );
}
