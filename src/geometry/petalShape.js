/**
 * Forma botánica de los tépalos.
 *
 * Cada tépalo se describe con una "espina": una curva en el plano
 * (radio, altura) de la flor, definida por el ángulo θ de su tangente
 * respecto al eje floral:
 *
 *   θ = 0°    → paralelo al eje (capullo)
 *   θ = 90°   → horizontal, hacia fuera
 *   θ > 90°   → punta recurvada hacia atrás (rasgo típico del lirio)
 *
 * La CPU integra esa curva (33 puntos por tépalo) y el vertex shader
 * construye la superficie a su alrededor. La geometría nunca se reconstruye.
 */

export const SPINE_POINTS = 33;
const SEGMENTS = SPINE_POINTS - 1;
const DEG = Math.PI / 180;

const KEYS = [0, 0.2, 0.4, 0.6, 0.8, 1];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Interpolación Catmull-Rom sobre claves equiespaciadas. */
function sampleKeys(values, v) {
  const n = KEYS.length - 1;
  const x = clamp01(v) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const f = x - i;
  const p1 = values[i];
  const p2 = values[i + 1];
  const p0 = i > 0 ? values[i - 1] : 2 * p1 - p2;
  const p3 = i < n - 1 ? values[i + 2] : 2 * p2 - p1;
  return (
    0.5 *
    (2 * p1 +
      (p2 - p0) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
      (3 * p1 - p0 - 3 * p2 + p3) * f * f * f)
  );
}

/** Perfiles de los dos verticilos: sépalos (externos) y pétalos (internos). */
const WHORLS = {
  sepal: {
    length: 2.36,
    width: 0.35,
    baseRadius: 0.085,
    closed: [13, 13, 7, -3, -15, -25],
    open: [14, 28, 50, 77, 116, 174],
    curvature: [2.6, 1.3, 0.7, 0.45, 0.3, 0.2],
  },
  petal: {
    length: 2.28,
    width: 0.53,
    baseRadius: 0.06,
    closed: [11, 11, 6, -3, -13, -21],
    open: [11, 22, 42, 66, 100, 152],
    curvature: [2.8, 1.25, 0.6, 0.35, 0.2, 0.1],
  },
};

/** Ruido determinista para que cada tépalo sea distinto pero reproducible. */
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const CLOSED_SCALE = 0.94; // longitud relativa del tépalo dentro del capullo

/**
 * Ajusta los ángulos del capullo para que la punta termine justo sobre el
 * eje floral (radio ≈ tipRadius) sea cual sea la longitud del tépalo.
 * Bisección sobre una corrección que crece hacia la punta.
 */
function closeTip(closed, length, baseRadius, tipRadius) {
  const h = (length * CLOSED_SCALE) / SEGMENTS;
  const bend = (i) => smoothstep(0.35, 0.95, i / SEGMENTS);
  const tipFor = (angle) => {
    let r = baseRadius;
    for (let i = 1; i < SPINE_POINTS; i++) {
      const a = closed[i - 1] - angle * bend(i - 1);
      const b = closed[i] - angle * bend(i);
      r += h * Math.sin((a + b) * 0.5);
    }
    return r;
  };
  let low = -0.5;
  let high = 0.9;
  for (let k = 0; k < 24; k++) {
    const mid = (low + high) / 2;
    if (tipFor(mid) > tipRadius) low = mid;
    else high = mid;
  }
  for (let i = 0; i < SPINE_POINTS; i++) closed[i] -= high * bend(i);
}

/** Crea la descripción inmutable de un tépalo (0-5). Pares: sépalos. */
export function createTepalShape(index) {
  const whorl = index % 2 === 0 ? 'sepal' : 'petal';
  const base = WHORLS[whorl];
  const rnd = (k) => hash(index * 13.7 + k) * 2 - 1;

  const closed = new Float32Array(SPINE_POINTS);
  const open = new Float32Array(SPINE_POINTS);
  const curvature = new Float32Array(SPINE_POINTS);
  const openVariation = 1 + rnd(1) * 0.06;

  for (let i = 0; i < SPINE_POINTS; i++) {
    const v = i / SEGMENTS;
    closed[i] = sampleKeys(base.closed, v) * DEG;
    open[i] = sampleKeys(base.open, v) * DEG * openVariation;
    curvature[i] = sampleKeys(base.curvature, v);
  }

  const length = base.length * (1 + rnd(3) * 0.03);
  closeTip(closed, length, base.baseRadius, whorl === 'sepal' ? 0.022 : 0.012);

  return {
    index,
    whorl,
    azimuth: (index * 60 + 30 + rnd(2) * 3.5) * DEG,
    length,
    width: base.width * (1 + rnd(4) * 0.04),
    baseRadius: base.baseRadius,
    twist: rnd(5) * 0.22,
    sideBend: rnd(6) * 0.1,
    rufflePhase: hash(index + 7.3) * Math.PI * 2,
    swayPhase: hash(index + 3.1) * Math.PI * 2,
    closed,
    open,
    curvature,
  };
}

/**
 * Integra la espina para el estado de animación actual.
 * Escribe vec4(radio, altura, θ, curvatura transversal) en `out`.
 *
 * @param {Float32Array} out    33 × vec4
 * @param {object} shape        resultado de createTepalShape
 * @param {object} state        { open, curl, flatten, expand }
 * @param {object} motion       { lean, drag }: balanceo e inercia de la punta
 * @returns {number} longitud de cada segmento (tangente de Hermite)
 */
export function writeSpine(out, shape, state, motion) {
  const length = shape.length * lerp(CLOSED_SCALE, 1, state.expand);
  const h = length / SEGMENTS;
  let r = shape.baseRadius;
  let y = 0;
  let prevTheta = 0;

  for (let i = 0; i < SPINE_POINTS; i++) {
    const v = i / SEGMENTS;
    // La base gira con `open`; la punta se recurva después, con `curl`.
    const w = lerp(state.open, state.curl, smoothstep(0.25, 0.95, v));
    const theta =
      lerp(shape.closed[i], shape.open[i], w) +
      motion.lean * (0.35 + 0.65 * v) +
      motion.drag * v * v;

    if (i > 0) {
      const mid = (theta + prevTheta) * 0.5;
      r += h * Math.sin(mid);
      y += h * Math.cos(mid);
    }
    prevTheta = theta;

    // Cerrado: el pétalo envuelve el eje (κ = 1/r). Abierto: se aplana.
    const wrap = 1 / Math.max(r * 1.04, 0.075);
    const o = i * 4;
    out[o] = r;
    out[o + 1] = y;
    out[o + 2] = theta;
    out[o + 3] = lerp(wrap, shape.curvature[i], state.flatten);
  }
  return h;
}
