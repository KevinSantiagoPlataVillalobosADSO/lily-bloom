import { Canvas } from '@react-three/fiber';
import { useState } from 'react';
import { LilyFlower } from '../components/LilyFlower';
import { AsciiRenderer } from '../effects/AsciiRenderer';
import { CameraRig } from './CameraRig';
import { Lights } from './Lights';
import { QualityGovernor } from './QualityGovernor';

// Niveles de calidad. Al degradar se reducen la resolución y las muestras por
// celda, nunca el número de caracteres: la imagen conserva su aspecto.
const QUALITY = [
  { dpr: 1, samples: [2, 3], shadow: 512 },
  { dpr: 1.5, samples: [3, 4], shadow: 1024 },
  { dpr: 2, samples: [4, 6], shadow: 1024 },
];

export function FlowerScene({ controller, field, reservedRef, density = 1, viewMesh = false }) {
  const [level, setLevel] = useState(QUALITY.length - 1);
  const quality = QUALITY[level];

  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={[1, quality.dpr]}
      camera={{ fov: 28, near: 1, far: 40, position: [0, 1, 9] }}
      gl={{ antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' }}
      fallback={<p>Esta flor necesita WebGL para poder dibujarse.</p>}
    >
      <QualityGovernor level={level} onDecline={() => setLevel((l) => Math.max(0, l - 1))} />
      <CameraRig field={field} reservedRef={reservedRef} still={controller.reducedMotion} />
      <Lights controller={controller} shadowSize={quality.shadow} />
      <LilyFlower controller={controller} breeze={field.breeze} />
      <AsciiRenderer
        controller={controller}
        field={field}
        density={density}
        samples={quality.samples}
        viewMesh={viewMesh}
      />
    </Canvas>
  );
}
