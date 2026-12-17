import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { createAntherGeometry, createStigmaGeometry } from '../geometry/reproductiveGeometry';
import { createTubeGeometry } from '../geometry/tubeGeometry';
import { createTubeMaterials } from '../materials/tubeMaterial';

const COUNT = 6;
const UP = new Vector3(0, 1, 0);
const lerp = (a, b, t) => a + (b - a) * t;

// Puntos de control (radio, altura) del filamento: capullo → flor abierta.
const FILAMENT_CLOSED = [[0.04, 0.0], [0.07, 0.45], [0.1, 0.9], [0.11, 1.28]];
const FILAMENT_OPEN = [[0.04, 0.0], [0.1, 0.55], [0.3, 1.08], [0.72, 1.46]];

/**
 * Centro de la flor: seis filamentos con anteras versátiles en "T" y un
 * estilo con estigma trilobulado. Todo instanciado: cuatro draw calls.
 */
export function Stamens({ controller }) {
  const anthers = useRef(null);
  const stigma = useRef(null);

  const parts = useMemo(() => {
    const filaments = createTubeGeometry({ count: COUNT, radial: 8, segments: 20, radii: [0.034, 0.025, 0] });
    const style = createTubeGeometry({ count: 1, radial: 10, segments: 20, radii: [0.044, 0.038, 0.014] });
    return {
      filaments,
      style,
      tube: createTubeMaterials({ color: '#f4f7fc', roughness: 0.55, glow: 0.34 }),
      antherGeometry: createAntherGeometry(),
      antherMaterial: new MeshStandardMaterial({
        color: '#cfc3b8',
        roughness: 0.95,
        emissive: '#cfc3b8',
        emissiveIntensity: 0.14,
      }),
      stigmaGeometry: createStigmaGeometry(),
      stigmaMaterial: new MeshStandardMaterial({ color: '#d4dae3', roughness: 0.4 }),
    };
  }, []);

  useEffect(
    () => () => {
      parts.filaments.geometry.dispose();
      parts.style.geometry.dispose();
      parts.tube.material.dispose();
      parts.tube.depthMaterial.dispose();
      parts.antherGeometry.dispose();
      parts.antherMaterial.dispose();
      parts.stigmaGeometry.dispose();
      parts.stigmaMaterial.dispose();
    },
    [parts],
  );

  const scratch = useMemo(
    () => ({
      p: Array.from({ length: 4 }, () => new Vector3()),
      tangent: new Vector3(),
      tangential: new Vector3(),
      direction: new Vector3(),
      dummy: new Object3D(),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const { p, tangent, tangential, direction, dummy } = scratch;
    const open = controller.flower.stamens;
    const time = controller.reducedMotion ? 0 : clock.elapsedTime;

    for (let i = 0; i < COUNT; i++) {
      const azimuth = ((i * 60 + 6 * Math.sin(i * 2.4)) * Math.PI) / 180;
      const spread = 1 + 0.1 * Math.sin(i * 4.1);
      const reach = 1 + 0.045 * Math.cos(i * 2.7);
      const sway = 0.018 * open * Math.sin(time * 0.8 + i * 1.7);
      const cos = Math.cos(azimuth);
      const sin = Math.sin(azimuth);

      for (let k = 0; k < 4; k++) {
        const radius = lerp(FILAMENT_CLOSED[k][0], FILAMENT_OPEN[k][0] * (k > 1 ? spread : 1), open) + (sway * k) / 3;
        const height = lerp(FILAMENT_CLOSED[k][1], FILAMENT_OPEN[k][1], open) * reach;
        p[k].set(cos * radius, height, -sin * radius);
      }
      parts.filaments.setCurve(i, p[0], p[1], p[2], p[3]);

      // La antera pivota: paralela al filamento en el capullo, en T al abrir.
      tangent.subVectors(p[3], p[2]).normalize();
      tangential.set(-sin, 0, -cos).applyAxisAngle(tangent, 0.5 * Math.sin(i * 3.3));
      direction.lerpVectors(tangent, tangential, open * 0.94).normalize();
      dummy.position.copy(p[3]);
      dummy.quaternion.setFromUnitVectors(UP, direction);
      dummy.scale.setScalar(lerp(0.78, 1, open));
      dummy.updateMatrix();
      anthers.current.setMatrixAt(i, dummy.matrix);
    }
    anthers.current.instanceMatrix.needsUpdate = true;

    // Estilo: algo más largo que los estambres y ligeramente curvado.
    const bend = lerp(0.01, 0.2, open) + 0.012 * open * Math.sin(time * 0.6);
    p[0].set(0, 0, 0);
    p[1].set(0, 0.6, 0);
    p[2].set(bend * 0.15, lerp(1.05, 1.2, open), bend * 0.3);
    p[3].set(bend * 0.45, lerp(1.5, 1.78, open), bend);
    parts.style.setCurve(0, p[0], p[1], p[2], p[3]);
    stigma.current.position.copy(p[3]);
    stigma.current.quaternion.setFromUnitVectors(UP, tangent.subVectors(p[3], p[2]).normalize());
    stigma.current.scale.setScalar(lerp(0.7, 1, open));
  });

  const tubeProps = {
    material: parts.tube.material,
    customDepthMaterial: parts.tube.depthMaterial,
    frustumCulled: false,
    // Sin sombra proyectada: a la escala de un carácter solo ensuciaría los
    // pétalos. La separación la aporta el realce de profundidad (cells.frag).
    receiveShadow: true,
  };

  return (
    <group>
      <mesh geometry={parts.filaments.geometry} {...tubeProps} />
      <mesh geometry={parts.style.geometry} {...tubeProps} />
      <instancedMesh
        ref={anthers}
        args={[parts.antherGeometry, parts.antherMaterial, COUNT]}
        frustumCulled={false}
      />
      <mesh ref={stigma} geometry={parts.stigmaGeometry} material={parts.stigmaMaterial} />
    </group>
  );
}
