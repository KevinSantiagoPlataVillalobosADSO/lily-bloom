/** Piezas con las que se dibujan los fondos de la canción. */
const { sin, cos, floor, min, max, PI } = Math;
/** Como `Math.hypot`, pero varias veces más rápida: se llama en cada celda. */
export const hypot = (x, y) => Math.sqrt(x * x + y * y);
export const fract = (x) => x - floor(x);
export const clamp = (x) => min(1, max(0, x));
export const step = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

export const hash = (x, y = 0) => fract(sin(x * 127.1 + y * 311.7) * 43758.5453);

export function noise(x, y) {
  const i = floor(x);
  const j = floor(y);
  const u = step(0, 1, x - i);
  const v = step(0, 1, y - j);
  const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u;
  return top * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
export const clouds = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3) * 0.15;

/** Distancia de un punto al segmento que sale del origen con ángulo `a`. */
export function hand(x, y, a, length) {
  const dx = sin(a);
  const dy = -cos(a);
  const k = min(length, max(0, x * dx + y * dy));
  return hypot(x - dx * k, y - dy * k);
}

/** Estrellas fijas que titilan; devuelve 0 casi siempre. */
export function star(out, col, row, t, amount) {
  const seed = hash(col, row);
  if (seed > amount) return 0;
  out.char = '.+*:'[floor(hash(row, col) * 4)];
  return 0.35 + 0.5 * sin(t * (1 + seed * 90) + seed * 900) ** 2;
}

/** Distancia de un punto al segmento que va de (ax, ay) a (bx, by). */
export function segment(x, y, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  return hypot(x - ax - dx * k, y - ay - dy * k);
}

/** Un ángulo llevado al tramo de -PI a PI. */
export const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));

/** Carácter de un dibujo hecho a mano, centrado en (cx, cy); ' ' si no toca. */
export const sprite = (rows, x, y, cx, cy, across, down) =>
  rows[Math.round((y - cy) / down + (rows.length - 1) / 2)]?.[Math.round((x - cx) / across + (rows[0].length - 1) / 2)] ?? ' ';
