import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { SPINE_POINTS, createTepalShape, writeSpine } from '../geometry/petalShape';
import { createPetalMaterials, uploadSpine } from '../materials/petalMaterial';

const COLORS = { sepal: '#e6ebf3', petal: '#f7f9fd' };

/**
 * Un tépalo. Comparte la geometría con los demás, pero tiene material, forma
 * y estado de animación propios, así que se mueve de manera independiente.
 */
export function Petal({ index, geometry, controller, breeze }) {
  const shape = useMemo(() => createTepalShape(index), [index]);
  const { material, depthMaterial, uniforms } = useMemo(
    () => createPetalMaterials({ shape, color: COLORS[shape.whorl] }),
    [shape],
  );
  const live = useRef({
    spine: new Float32Array(SPINE_POINTS * 4),
    motion: { lean: 0, drag: 0 },
    previousOpen: 0,
  });

  useEffect(
    () => () => {
      material.dispose();
      depthMaterial.dispose();
    },
    [material, depthMaterial],
  );

  useFrame(({ clock }, delta) => {
    const { spine, motion } = live.current;
    const state = controller.tepals[index];
    const dt = Math.min(delta, 1 / 20);

    // Inercia: la punta se retrasa respecto a la base según la velocidad.
    const velocity = dt > 0 ? (state.open - live.current.previousOpen) / dt : 0;
    live.current.previousOpen = state.open;
    motion.drag += (-velocity * 1.1 - motion.drag) * (1 - Math.exp(-dt * 5));

    // Respiración: dos ondas lentas desfasadas por tépalo.
    if (controller.reducedMotion) {
      motion.lean = 0;
    } else {
      const t = clock.elapsedTime;
      const p = shape.swayPhase;
      const amplitude = 0.006 + 0.026 * state.open;
      motion.lean = amplitude * (Math.sin(t * 0.62 + p) + 0.5 * Math.sin(t * 1.13 + p * 2.3));
      // Temblor cuando una onda alcanza la flor.
      motion.lean += breeze.amount * (0.02 + 0.06 * state.open) * Math.sin(t * 7.5 + p);
    }

    const segment = writeSpine(spine, shape, state, motion);
    uploadSpine(uniforms, spine, segment);

    // En el capullo la lámina es más estrecha: crece al desplegarse.
    uniforms.uWidth.value = shape.width * (0.6 + 0.4 * state.expand);
    uniforms.uRuffle.value.x = 0.006 + 0.05 * state.ruffle;
    uniforms.uSkew.value.set(shape.twist * state.open, shape.sideBend * state.open);
    uniforms.uOpenness.value = state.open;
  });

  return (
    <mesh
      geometry={geometry}
      material={material}
      customDepthMaterial={depthMaterial}
      rotation-y={shape.azimuth}
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}
