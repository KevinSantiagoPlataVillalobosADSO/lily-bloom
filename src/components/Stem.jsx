import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Vector3 } from 'three';
import { bezierPoint, createTubeGeometry } from '../geometry/tubeGeometry';
import { createTubeMaterials } from '../materials/tubeMaterial';
import { Leaf } from './Leaf';

// Hojas: posición en el tallo, orientación, tamaño y caída.
const LEAVES = [
  { t: 0.34, azimuth: 2.75, length: 1.75, width: 0.15, lift: 0.62, droop: 1.15 },
  { t: 0.45, azimuth: 0.15, length: 1.6, width: 0.14, lift: 0.5, droop: 1.2 },
  { t: 0.56, azimuth: 3.7, length: 1.3, width: 0.12, lift: 0.55, droop: 1.0 },
  { t: 0.66, azimuth: -0.75, length: 1.05, width: 0.1, lift: 0.5, droop: 0.95 },
];

/** Tallo curvo que se inclina con el peso de la flor, con hojas lanceoladas. */
export function Stem({ curve, geometry }) {
  const leaves = useRef([]);
  const point = useMemo(() => new Vector3(), []);
  const tube = useMemo(
    () => createTubeGeometry({ count: 1, radial: 12, segments: 48, radii: [0.085, 0.058, 0.04] }),
    [],
  );
  const { material, depthMaterial } = useMemo(
    () => createTubeMaterials({ color: '#bcc6d1', roughness: 0.75, fade: [0.05, 0.6], glow: 0.2 }),
    [],
  );

  useEffect(
    () => () => {
      tube.geometry.dispose();
      material.dispose();
      depthMaterial.dispose();
    },
    [tube, material, depthMaterial],
  );

  useFrame(() => {
    const { p0, p1, p2, p3 } = curve;
    tube.setCurve(0, p0, p1, p2, p3);
    LEAVES.forEach((leaf, i) => {
      leaves.current[i]?.position.copy(bezierPoint(point, leaf.t, p0, p1, p2, p3));
    });
  });

  return (
    <group>
      <mesh
        geometry={tube.geometry}
        material={material}
        customDepthMaterial={depthMaterial}
        frustumCulled={false}
        castShadow
        receiveShadow
      />
      {LEAVES.map((leaf, i) => (
        <group key={leaf.t} ref={(node) => void (leaves.current[i] = node)}>
          <Leaf {...leaf} geometry={geometry} />
        </group>
      ))}
    </group>
  );
}
