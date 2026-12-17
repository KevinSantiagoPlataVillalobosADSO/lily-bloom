import { useEffect, useMemo } from 'react';
import { SPINE_POINTS } from '../geometry/petalShape';
import { createPetalMaterials, uploadSpine } from '../materials/petalMaterial';

/**
 * Hoja lanceolada. Reutiliza la malla y el shader del tépalo con una espina
 * fija, de modo que no añade geometría ni programas nuevos.
 */
export function Leaf({ geometry, azimuth, length, width, lift, droop }) {
  const { material, depthMaterial, uniforms } = useMemo(
    () =>
      createPetalMaterials({
        shape: { length, width, twist: 0.35, sideBend: 0.06, rufflePhase: azimuth },
        color: '#a9b4be',
        roughness: 0.7,
        look: { claw: 0.35, relief: [0.03, 0.012, 0.0], occlusion: 0.35, translucency: 0.3, thickness: 0.018 },
      }),
    [azimuth, length, width],
  );

  useEffect(() => {
    const spine = new Float32Array(SPINE_POINTS * 4);
    const h = length / (SPINE_POINTS - 1);
    let r = 0.02;
    let y = 0;
    for (let i = 0; i < SPINE_POINTS; i++) {
      const v = i / (SPINE_POINTS - 1);
      const theta = lift + droop * Math.pow(v, 1.4);
      if (i > 0) {
        r += h * Math.sin(theta);
        y += h * Math.cos(theta);
      }
      spine.set([r, y, theta, 3.2 - 2.2 * v], i * 4);
    }
    uploadSpine(uniforms, spine, h);
    uniforms.uOpenness.value = 1;
    return () => {
      material.dispose();
      depthMaterial.dispose();
    };
  }, [uniforms, material, depthMaterial, length, lift, droop]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      customDepthMaterial={depthMaterial}
      rotation-y={azimuth}
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}
