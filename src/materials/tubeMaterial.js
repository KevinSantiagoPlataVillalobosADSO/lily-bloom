import deformPars from '../shaders/tube.deform.glsl?raw';
import { createDeformMaterials } from './deformMaterial';

/**
 * `fade`: el tubo emerge de la oscuridad desde su base (tallo).
 * `glow`: luz propia tenue que imita la translucidez de filamentos finos.
 */
export function createTubeMaterials({ color, roughness = 0.7, fade = [0, 0], glow = 0 }) {
  const [from, to] = fade.map((x) => x.toFixed(3));
  const hasFade = fade[1] > fade[0];

  return createDeformMaterials({
    key: `lily-tube-${from}-${to}`,
    deform: { pars: deformPars, call: 'deformTube' },
    parameters: { color, roughness, metalness: 0, emissive: color, emissiveIntensity: glow },
    patchFragment: (source) =>
      source
        .replace('#include <common>', '#include <common>\nvarying float vTubeT;')
        .replace(
          '#include <color_fragment>',
          hasFade
            ? `#include <color_fragment>\ndiffuseColor.rgb *= smoothstep(${from}, ${to}, vTubeT);`
            : '#include <color_fragment>',
        ),
  });
}
