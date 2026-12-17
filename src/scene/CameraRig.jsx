import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { MathUtils } from 'three';
import { composeFrame } from './layout';

const TARGET_Y = -0.12;
const ELEVATION = 0.1;

/**
 * Encuadre adaptable y deriva muy lenta de la cámara. El dedo o el cursor
 * añaden un leve paralaje que hace evidente que la escena es tridimensional.
 */
export function CameraRig({ field, reservedRef, still = false }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const distance = useRef(9);
  const offset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const { width, height } = size;
    const reserved = reservedRef.current?.getBoundingClientRect().bottom ?? 0;
    const frame = composeFrame(size, reserved);
    distance.current = frame.visibleHeight / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2));
    // Desplaza la imagen, no la cámara: la perspectiva de la flor no cambia.
    camera.setViewOffset(width, height, -frame.offsetX, -frame.offsetY, width, height);
    field.setAspect(width / height);
    field.flower.set((width / 2 + frame.offsetX) / height, 0.5 - frame.offsetY / height);
  }, [camera, size, field, reservedRef]);

  useFrame(({ clock }, delta) => {
    field.update(delta, clock.elapsedTime);

    const time = still ? 0 : clock.elapsedTime;
    const ease = 1 - Math.exp(-Math.min(delta, 0.1) * 1.6);
    offset.current.x += (field.pointer.x * 0.2 - offset.current.x) * ease;
    offset.current.y += (field.pointer.y * 0.09 - offset.current.y) * ease;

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
