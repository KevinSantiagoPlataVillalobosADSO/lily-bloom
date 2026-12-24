/**
 * La forma de las hojas. El lomo es el eje Y; `u` va de 0 (lomo) a 1 (borde)
 * y se recorre midiendo papel, así la hoja se dobla pero no se estira.
 */
export const PAGE = { width: 1, height: 1.42 };
export const SEGMENTS = 30;
export const ROWS = 10;
export const SHEET = 0.0072; // lo que engorda el taco por cada hoja

const { sin, cos, atan, exp, PI, min, max } = Math;

/** Pendiente de una hoja acostada sobre un taco de alto `h`: sube junto al lomo. */
const slope = (h, u, bulge) => {
  const lambda = 0.045 + h * 0.55;
  return (h / lambda) * exp(-u / lambda) + bulge * PI * cos(PI * u);
};

/**
 * Perfil (x, z) de una hoja. `t` es el giro: 0 a la derecha, 1 a la izquierda.
 * `bend` adelanta el borde (con el dedo) o lo atrasa (al caer), y `skew`
 * levanta primero una esquina; `yn` va de -1 a 1 a lo alto.
 */
export function trace(out, { right, left, t, bend = 0, skew = 0, bulge = 0.013 }, yn = 0) {
  const lift = sin(PI * t);
  let x = 0;
  let z = 0;
  out[0] = 0;
  out[1] = 0;
  for (let i = 1; i <= SEGMENTS; i++) {
    const u = (i - 0.5) / SEGMENTS;
    const a = atan(slope(right, u, bulge));
    const b = PI - atan(slope(left, u, bulge));
    const s = min(1, max(0, t + lift * (bend * (u - 0.4) + skew * yn * (0.15 + 0.55 * u))));
    const angle = a + (b - a) * s;
    x += cos(angle) / SEGMENTS;
    z += sin(angle) / SEGMENTS;
    out[i * 2] = x;
    out[i * 2 + 1] = z;
  }
  return out;
}

const line = new Float32Array((SEGMENTS + 1) * 2);

/** Escribe la hoja en una geometría de plano de SEGMENTS × ROWS. */
export function shapeLeaf(geometry, state, raise = 0) {
  const position = geometry.attributes.position;
  for (let j = 0; j <= ROWS; j++) {
    const yn = 1 - (2 * j) / ROWS;
    trace(line, state, yn);
    for (let i = 0; i <= SEGMENTS; i++) {
      position.setXYZ(j * (SEGMENTS + 1) + i, line[i * 2], (yn * PAGE.height) / 2, line[i * 2 + 1] + raise);
    }
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** Taco de hojas: la cara de arriba sigue el perfil y los cantos bajan a la mesa. */
export function shapeBlock(geometry, height, side, bulge) {
  const flat = { right: height, left: height, t: side > 0 ? 0 : 1, bulge };
  trace(line, flat);
  const { position, uv } = geometry.attributes;
  const half = PAGE.height / 2;
  let k = 0;
  const put = (x, y, z, a, b) => {
    position.setXYZ(k, x, y, z);
    uv.setXY(k, a, b);
    k += 1;
  };
  for (const end of [-1, 1]) {
    for (let i = 0; i <= SEGMENTS; i++) {
      put(line[i * 2], end * half, 0, i / SEGMENTS, 0);
      put(line[i * 2], end * half, line[i * 2 + 1], i / SEGMENTS, line[i * 2 + 1] * 9);
    }
  }
  const x = line[SEGMENTS * 2];
  const z = line[SEGMENTS * 2 + 1];
  put(x, -half, 0, 0, 0);
  put(x, -half, z, 0, z * 9);
  put(x, half, 0, 1, 0);
  put(x, half, z, 1, z * 9);
  position.needsUpdate = true;
  uv.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** Punto de una hoja en reposo, para posar la pluma y saber qué se toca. */
export function restingPoint(u, height, target) {
  trace(line, { right: height, left: height, t: 0 });
  const at = min(SEGMENTS - 0.001, max(0, u * SEGMENTS));
  const i = Math.floor(at);
  const k = at - i;
  target.x = line[i * 2] + (line[i * 2 + 2] - line[i * 2]) * k;
  target.z = line[i * 2 + 1] + (line[i * 2 + 3] - line[i * 2 + 1]) * k;
  return target;
}
