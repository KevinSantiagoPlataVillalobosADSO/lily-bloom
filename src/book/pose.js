import { MathUtils } from 'three';

export const FOV = 30;
const HALF = Math.tan(MathUtils.degToRad(FOV / 2));

/** El libro cerrado sobre la mesa: centro, hueco que ocupa e inclinación. */
export const CLOSED = { x: 0.5, w: 1.34, h: 1.86, tilt: 0.3, side: -0.1 };

/** Distancia desde la que cabe un hueco de w × h entre la barra y los botones. */
export const reach = ({ width, height, top, bottom }, w, h) =>
  Math.max((h * height) / (2 * HALF * (height - top - bottom)), (w * height) / (2 * HALF * width));

/** Cuánto sube la imagen para quedar centrada en ese hueco. */
export const liftFor = ({ height, top, bottom }, far) => ((top - bottom) / height) * far * HALF;

export function placeCamera(camera, { x, far, tilt, side, lift }) {
  camera.position.set(x + far * Math.sin(side), lift - far * Math.sin(tilt), far * Math.cos(tilt) * Math.cos(side));
  camera.up.set(0, 1, 0);
  camera.lookAt(x, lift, 0.04);
  camera.updateMatrixWorld();
}

/** Lo que tapan la barra y los botones: es el relleno de `.poems`. */
export function readPads(element) {
  const { paddingTop, paddingBottom } = getComputedStyle(element);
  return { top: parseFloat(paddingTop), bottom: parseFloat(paddingBottom) };
}
