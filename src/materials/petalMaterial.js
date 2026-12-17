import { Vector2, Vector3, Vector4 } from 'three';
import deformPars from '../shaders/petal.deform.glsl?raw';
import surfacePars from '../shaders/petal.surface.glsl?raw';
import { SPINE_POINTS } from '../geometry/petalShape';
import { createDeformMaterials } from './deformMaterial';

const patchFragment = (source) =>
  source
    .replace('#include <common>', `#include <common>\n${surfacePars}`)
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float occlusion = petalOcclusion();
       diffuseColor.rgb *= petalAlbedo() * occlusion;`,
    )
    .replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       #if NUM_DIR_LIGHTS > 0
         // Luz que atraviesa el tejido cuando incide por la cara opuesta.
         float through = max(dot(-normal, directionalLights[0].direction), 0.0);
         float thin = mix(0.45, 1.0, abs(vPetal.x)) * smoothstep(0.05, 0.6, vPetal.y);
         reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color
           * through * thin * uTranslucency * RECIPROCAL_PI;
       #endif`,
    );

/** Material propio de cada tépalo (u hoja), con sus uniforms de forma. */
export function createPetalMaterials({ shape, color, roughness = 0.62, look = {} }) {
  const uniforms = {
    uSpine: { value: Array.from({ length: SPINE_POINTS }, () => new Vector4()) },
    uSegment: { value: shape.length / (SPINE_POINTS - 1) },
    uWidth: { value: shape.width },
    uThickness: { value: look.thickness ?? 0.034 },
    uClaw: { value: look.claw ?? 0.24 },
    uRelief: { value: new Vector3(...(look.relief ?? [0.035, 0.03, 0.05])) },
    uRuffle: { value: new Vector2(0, shape.rufflePhase) },
    uSkew: { value: new Vector2(shape.twist, shape.sideBend) },
    uOpenness: { value: 0 },
    uOcclusion: { value: look.occlusion ?? 1 },
    uTranslucency: { value: look.translucency ?? 0.85 },
  };

  return createDeformMaterials({
    key: 'lily-petal',
    deform: { pars: deformPars, call: 'deformPetal' },
    uniforms,
    parameters: { color, roughness, metalness: 0 },
    patchFragment,
  });
}

/** Copia una espina plana (Float32Array) a los uniforms del material. */
export function uploadSpine(uniforms, spine, segment) {
  const points = uniforms.uSpine.value;
  for (let i = 0; i < SPINE_POINTS; i++) points[i].fromArray(spine, i * 4);
  uniforms.uSegment.value = segment;
}
