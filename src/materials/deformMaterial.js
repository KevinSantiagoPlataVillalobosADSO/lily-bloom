import { MeshDepthMaterial, MeshStandardMaterial } from 'three';

/**
 * Inserta una deformación GLSL en los materiales estándar de three.js.
 * Así se conservan su iluminación y sus sombras, y el material de
 * profundidad comparte los mismos uniforms: la sombra sigue a la forma.
 */
function injectDeform(shader, { pars, call }, uniforms, hasNormal) {
  Object.assign(shader.uniforms, uniforms);
  const compute = `vec3 deformedPosition; vec3 deformedNormal; ${call}(position, deformedPosition, deformedNormal);`;

  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${pars}`);

  if (hasNormal) {
    shader.vertexShader = shader.vertexShader
      .replace('#include <beginnormal_vertex>', `${compute}\nvec3 objectNormal = deformedNormal;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = deformedPosition;');
  } else {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `${compute}\nvec3 transformed = deformedPosition;`,
    );
  }
}

export function createDeformMaterials({ key, deform, uniforms = {}, parameters, patchFragment }) {
  const material = new MeshStandardMaterial(parameters);
  material.onBeforeCompile = (shader) => {
    injectDeform(shader, deform, uniforms, true);
    if (patchFragment) shader.fragmentShader = patchFragment(shader.fragmentShader);
  };
  // Todos los materiales con la misma clave comparten un único programa.
  material.customProgramCacheKey = () => key;

  const depthMaterial = new MeshDepthMaterial();
  depthMaterial.onBeforeCompile = (shader) => injectDeform(shader, deform, uniforms, false);
  depthMaterial.customProgramCacheKey = () => `${key}-depth`;

  return { material, depthMaterial, uniforms };
}
