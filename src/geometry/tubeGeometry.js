import {
  BufferAttribute,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
} from 'three';

/**
 * Tubos instanciados a lo largo de curvas de Bézier cúbicas. Una sola draw
 * call por grupo: la usan el tallo, los seis filamentos y el estilo.
 * El vertex shader (tube.deform.glsl) evalúa la curva; para doblar un tubo
 * basta con actualizar sus cuatro puntos de control.
 */
export function createTubeGeometry({ count, radial = 10, segments = 24, radii }) {
  const cols = radial + 1;
  const data = new Float32Array(cols * (segments + 1) * 3);
  const index = [];
  let p = 0;

  for (let j = 0; j <= segments; j++) {
    for (let i = 0; i <= radial; i++) {
      data[p++] = (i / radial) * Math.PI * 2;
      data[p++] = j / segments;
      data[p++] = 0;
    }
  }
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < radial; i++) {
      const a = j * cols + i;
      const d = a + cols;
      index.push(a, a + 1, d + 1, a, d + 1, d);
    }
  }

  const geometry = new InstancedBufferGeometry();
  geometry.instanceCount = count;
  geometry.setAttribute('position', new BufferAttribute(data, 3));
  geometry.setIndex(index);

  const controls = ['aP0', 'aP1', 'aP2', 'aP3'].map((name) => {
    const attribute = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    attribute.setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, attribute);
    return attribute;
  });

  const radius = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
  for (let i = 0; i < count; i++) radius.setXYZ(i, ...radii);
  geometry.setAttribute('aRadius', radius);

  /** Actualiza los puntos de control (Vector3) de una instancia. */
  const setCurve = (i, p0, p1, p2, p3) => {
    [p0, p1, p2, p3].forEach((point, k) => {
      controls[k].setXYZ(i, point.x, point.y, point.z);
      controls[k].needsUpdate = true;
    });
  };

  return { geometry, setCurve };
}

/** Punto de una Bézier cúbica (misma fórmula que el shader). */
export function bezierPoint(out, t, p0, p1, p2, p3) {
  const s = 1 - t;
  return out
    .set(0, 0, 0)
    .addScaledVector(p0, s * s * s)
    .addScaledVector(p1, 3 * s * s * t)
    .addScaledVector(p2, 3 * s * t * t)
    .addScaledVector(p3, t * t * t);
}

/** Tangente unitaria de una Bézier cúbica. */
export function bezierTangent(out, t, p0, p1, p2, p3) {
  const s = 1 - t;
  return out
    .set(0, 0, 0)
    .addScaledVector(p0, -s * s)
    .addScaledVector(p1, s * s - 2 * s * t)
    .addScaledVector(p2, 2 * s * t - t * t)
    .addScaledVector(p3, t * t)
    .normalize();
}
