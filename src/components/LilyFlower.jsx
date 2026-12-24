import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Vector3 } from 'three';
import { createPetalGeometry } from '../geometry/petalGeometry';
import { Petal } from './Petal';
import { Stamens } from './Stamens';
import { Stem } from './Stem';

const TEPALS = [0, 1, 2, 3, 4, 5];
const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;

// Inclinación del eje floral y posición del cuello: capullo → flor abierta.
const TILT = { closed: 10 * DEG, open: 57 * DEG };
const NECK = { closed: [-0.95, 0.1], open: [-0.42, -0.45] }; // (y, z)

/** La planta completa: corola, estambres, tallo y hojas. */
export function LilyFlower({ controller, breeze }) {
  const plant = useRef(null);
  const head = useRef(null);
  const geometry = useMemo(() => createPetalGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  // Curva del tallo, compartida con Stem. Vive fuera del estado de React.
  const curve = useMemo(
    () => ({
      p0: new Vector3(0.1, -6.2, -0.5),
      p1: new Vector3(0.05, -3.6, -0.85),
      p2: new Vector3(),
      p3: new Vector3(),
    }),
    [],
  );

  useFrame(({ clock }) => {
    plant.current.visible = !controller.scattered;
    const { nod, rest } = controller.flower;
    const time = controller.reducedMotion ? 0 : clock.elapsedTime;

    const gust = breeze.side * 0.05;
    const sway = 0.014 * Math.sin(time * 0.43) + 0.008 * Math.sin(time * 0.91 + 1.3);
    const tilt = lerp(TILT.closed, TILT.open, nod) + sway * (0.5 + rest);
    const y = lerp(NECK.closed[0], NECK.open[0], nod);
    const z = lerp(NECK.closed[1], NECK.open[1], nod);

    curve.p3.set(0, y, z);
    // El último tramo del tallo llega alineado con el eje de la flor.
    curve.p2.set(0, y - Math.cos(tilt) * 1.25, z - Math.sin(tilt) * 1.25);

    head.current.position.copy(curve.p3);
    head.current.rotation.set(tilt, 0, sway * 0.6 - gust);
    // Prioridad -1: la curva se actualiza antes de que la lean Stem y Petal.
  }, -1);

  return (
    <group ref={plant} rotation-y={-0.32}>
      <Stem curve={curve} geometry={geometry} />
      <group ref={head}>
        {TEPALS.map((index) => (
          <Petal key={index} index={index} geometry={geometry} controller={controller} breeze={breeze} />
        ))}
        <Stamens controller={controller} />
      </group>
    </group>
  );
}
