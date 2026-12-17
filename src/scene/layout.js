/** Debe coincidir con la media query de composición lateral en styles.css. */
const SIDE_BY_SIDE = 1.45;

// Espacio que necesita la flor abierta, en unidades de escena.
const FLOWER = { width: 3.85, height: 3.75, stemmed: 4.25 };

/**
 * Encuadre según la pantalla. En vertical la flor ocupa el hueco entre el
 * mensaje y el botón; en horizontal se desplaza a la derecha del mensaje.
 *
 * @param {number} reserved píxeles ocupados por el mensaje desde arriba
 * @returns altura visible en unidades de escena y desplazamiento en píxeles
 */
export function composeFrame({ width, height }, reserved) {
  if (width / height >= SIDE_BY_SIDE) {
    return { visibleHeight: FLOWER.stemmed, offsetX: width * 0.13, offsetY: 0 };
  }
  const footer = 84;
  const room = Math.max(height - reserved - footer, height * 0.4);
  const unitsPerPixel = Math.max(FLOWER.width / width, FLOWER.height / room);
  return {
    visibleHeight: unitsPerPixel * height,
    offsetX: 0,
    offsetY: reserved + room / 2 - height / 2,
  };
}
