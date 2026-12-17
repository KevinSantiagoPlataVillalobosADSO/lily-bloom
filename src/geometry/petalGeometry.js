import { BufferAttribute, BufferGeometry } from 'three';

/**
 * Malla paramétrica de un tépalo: dos láminas (haz y envés) que se unen en
 * los bordes y encierran un volumen delgado. `position` no guarda posiciones
 * finales sino coordenadas (u, v, cara); petal.deform.glsl hace el resto.
 *
 *   u    ∈ [-1, 1]  a lo ancho
 *   v    ∈ [0, 1]   de la base a la punta
 *   cara ∈ {+1, -1} haz (interior) / envés (exterior)
 */
export function createPetalGeometry(segmentsU = 24, segmentsV = 60) {
  const cols = segmentsU + 1;
  const rows = segmentsV + 1;
  const data = new Float32Array(cols * rows * 2 * 3);
  const index = new Uint16Array(segmentsU * segmentsV * 2 * 6);
  let p = 0;
  let q = 0;

  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? 1 : -1;
    const offset = s * cols * rows;

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        data[p++] = (i / segmentsU) * 2 - 1;
        data[p++] = j / segmentsV;
        data[p++] = side;
      }
    }

    for (let j = 0; j < segmentsV; j++) {
      for (let i = 0; i < segmentsU; i++) {
        const a = offset + j * cols + i;
        const b = a + 1;
        const c = a + cols + 1;
        const d = a + cols;
        const quad = side > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
        for (const k of quad) index[q++] = k;
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(data, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}
