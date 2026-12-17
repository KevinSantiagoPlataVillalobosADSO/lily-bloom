import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';

const WARMUP = 1.5; // s: compilación de shaders y primera subida a la GPU
const WINDOW = 90; // fotogramas por medición
const TARGET = 1 / 42; // por debajo de ~42 fps se reduce la calidad
const THROTTLED = 0.2; // s: pestaña oculta o ventana tapada, no es coste real

/**
 * Vigila la fluidez y pide bajar un nivel de calidad si no se sostiene.
 * Solo baja, nunca sube: así no oscila en equipos que están en el límite.
 */
export function QualityGovernor({ level, onDecline }) {
  const sample = useRef({ age: 0, time: 0, frames: 0 });

  useEffect(() => {
    sample.current = { age: 0, time: 0, frames: 0 };
  }, [level]);

  useFrame((_, delta) => {
    if (level === 0 || delta > THROTTLED) return;
    const s = sample.current;
    s.age += delta;
    if (s.age < WARMUP) return;

    s.time += delta;
    s.frames += 1;
    if (s.frames < WINDOW) return;

    if (s.time / s.frames > TARGET) onDecline();
    s.time = 0;
    s.frames = 0;
  });

  return null;
}
