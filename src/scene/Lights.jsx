import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color } from 'three';

const FILL = { closed: 1.7, open: 0.3, midway: 1.5 };

/**
 * Luz principal suave desde arriba, contraluz azulado y relleno frontal.
 * La luz cenital apenas roza los pétalos verticales del capullo: el relleno
 * lo modela al principio, alcanza el envés de los pétalos a media apertura y
 * cede cuando la flor abierta ya recibe la luz de lleno. El contraluz pasa
 * del azul de la noche al rosa del amanecer.
 */
export function Lights({ controller, shadowSize = 1024 }) {
  const fill = useRef(null);
  const rim = useRef(null);
  const tones = useMemo(() => ({ night: new Color('#b9cdf2'), dawn: new Color('#ffab8c') }), []);

  useFrame(() => {
    const { nod, dawn } = controller.flower;
    rim.current.color.lerpColors(tones.night, tones.dawn, dawn);
    rim.current.intensity = 1.5 + 1.9 * dawn;
    fill.current.intensity =
      FILL.closed + (FILL.open - FILL.closed) * nod * nod + FILL.midway * Math.sin(Math.PI * nod);
  });

  return (
    <>
      <directionalLight
        key={shadowSize}
        position={[-3.4, 6.4, 2.3]}
        intensity={3.1}
        color="#fbfcff"
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-2.6}
        shadow-camera-right={2.6}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-2.6}
        shadow-camera-near={2}
        shadow-camera-far={12}
        shadow-radius={3}
        shadow-intensity={0.78}
        shadow-bias={-0.0015}
        shadow-normalBias={0.045}
      />
      <directionalLight ref={fill} position={[-4.4, 0.9, 5]} intensity={FILL.closed} color="#eef3ff" />
      <directionalLight ref={rim} position={[3.5, 0.9, -4.2]} intensity={1.5} color="#b9cdf2" />
      <hemisphereLight args={['#dbe6fb', '#1a1e27', 0.75]} />
    </>
  );
}
