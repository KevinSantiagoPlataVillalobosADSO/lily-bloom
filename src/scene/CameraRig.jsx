import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { MathUtils } from 'three';

const TARGET_Y = -0.16;
const FRAME_HEIGHT = 4.25; // altura visible mínima, en unidades de escena
const FRAME_WIDTH = 3.75; // ancho que debe caber siempre (pantallas verticales)
const ELEVATION = 0.1;

/**
 * Encuadre adaptable y deriva muy lenta de la cámara. El puntero añade un
 * leve paralaje que hace evidente que la escena es tridimensional.
 */
export function CameraRig({ still = false }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const distance = useRef(9);
  const offset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const height = Math.max(FRAME_HEIGHT, FRAME_WIDTH / aspect);
    distance.current = height / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2));
  }, [camera, size]);

  useFrame(({ clock, pointer }, delta) => {
    const time = still ? 0 : clock.elapsedTime;
    const follow = still ? 0 : 1;
    const ease = 1 - Math.exp(-Math.min(delta, 0.1) * 1.6);
    offset.current.x += (pointer.x * 0.2 * follow - offset.current.x) * ease;
    offset.current.y += (pointer.y * 0.09 * follow - offset.current.y) * ease;

    const yaw = 0.085 * Math.sin(time * 0.16) + offset.current.x;
    const pitch = ELEVATION + 0.02 * Math.sin(time * 0.21 + 1) + offset.current.y;
    const d = distance.current;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * d,
      TARGET_Y + Math.sin(pitch) * d,
      Math.cos(yaw) * Math.cos(pitch) * d,
    );
    camera.lookAt(0, TARGET_Y, 0);
  }, -2);

  return null;
}
