/**
 * Mantener el dedo sobre la flor. `onPress` dice si aceptó el gesto; `onLet`
 * avisa al soltar o al salirse. Devuelve la limpieza.
 */
export function bindHold(element, flower, { onPress, onLet }) {
  let pointer = null;

  /** Distancia a la flor, donde 1 es su borde. */
  const reach = (event) => {
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.height - flower.x;
    const y = 1 - (event.clientY - box.top) / box.height - flower.y;
    return Math.hypot(x, y) / flowerRadius(box);
  };
  const down = (event) => {
    if (!event.isPrimary || event.button > 0 || event.target.closest('button') || reach(event) > 1) return;
    if (onPress()) pointer = event.pointerId;
  };
  const move = (event) => {
    if (event.pointerId === pointer && reach(event) > 1.4) up(event);
  };
  const up = (event) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    onLet();
  };
  // En Android, dejar el dedo quieto abriría el menú de copiar.
  const menu = (event) => event.preventDefault();

  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: up, contextmenu: menu };
  Object.entries(listeners).forEach(([type, fn]) => element.addEventListener(type, fn));
  return () => Object.entries(listeners).forEach(([type, fn]) => element.removeEventListener(type, fn));
}

/** Radio de la flor abierta, en alturas de pantalla. */
export const flowerRadius = ({ width, height }) => Math.min(0.38, (0.45 * width) / height);
