import { SphereGeometry } from 'three';

/** Aplica una función a cada vértice y recalcula normales. */
function deform(geometry, fn) {
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = fn(position.getX(i), position.getY(i), position.getZ(i));
    position.setXYZ(i, x, y, z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Antera: cuerpo alargado y levemente arqueado con el surco que separa las
 * dos tecas. Longitud sobre el eje Y; se une al filamento en el origen.
 */
export function createAntherGeometry({ length = 0.42, width = 0.056 } = {}) {
  return deform(new SphereGeometry(1, 16, 22), (x, y, z) => {
    const body = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y), 3.2)), 0.5);
    const ring = Math.hypot(x, z) || 1;
    const nx = x / ring;
    const nz = z / ring;
    const groove = 1 - 0.42 * Math.exp(-Math.pow(nx / 0.34, 2));
    const radius = body * groove * width;
    const arch = -0.055 * y * y;
    return [nx * radius * 1.2, y * length * 0.5, nz * radius + arch];
  });
}

/** Estigma: cabezuela trilobulada que corona el estilo. */
export function createStigmaGeometry(radius = 0.1) {
  return deform(new SphereGeometry(1, 30, 16), (x, y, z) => {
    const angle = Math.atan2(z, x);
    const lobes = 0.78 + 0.3 * Math.cos(angle * 3);
    const dip = y > 0 ? 1 - 0.3 * Math.exp(-(x * x + z * z) / 0.12) : 1;
    return [x * lobes * radius, y * 0.62 * dip * radius, z * lobes * radius];
  });
}
