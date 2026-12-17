// Albedo, oclusión y translucidez del tépalo (fragment shader).

uniform float uOpenness;
uniform float uOcclusion;
uniform float uTranslucency;

varying vec3 vPetal;

float petalHash(vec2 p) {
  return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
}

// Brillo del tejido: nervaduras paralelas y papilas cerca de la garganta.
float petalAlbedo() {
  float u = vPetal.x;
  float v = vPetal.y;
  float inner = step(0.0, vPetal.z);

  float rib = exp(-u * u / 0.006) * (1.0 - smoothstep(0.55, 0.95, v));
  float veins = smoothstep(0.2, 0.5, abs(fract(u * 3.0 + 0.5) - 0.5));
  float albedo = 1.0 - 0.3 * rib - 0.17 * veins * (1.0 - 0.7 * abs(u));

  vec2 grid = vec2(u * 11.0, v * 34.0);
  vec2 id = floor(grid);
  vec2 jitter = vec2(petalHash(id), petalHash(id + 7.7)) * 0.5 + 0.25;
  float dotMask = 1.0 - smoothstep(0.1, 0.3, length(fract(grid) - jitter));
  float papillae = dotMask * step(0.45, petalHash(id + 3.1))
                 * smoothstep(0.1, 0.2, v) * (1.0 - smoothstep(0.36, 0.55, v))
                 * (1.0 - smoothstep(0.25, 0.7, abs(u)));
  return albedo * (1.0 - 0.38 * papillae * inner);
}

// La garganta de la trompeta recibe poca luz: es la principal pista de
// profundidad y el mapa de sombras por sí solo no la resuelve.
float petalOcclusion() {
  float inner = step(0.0, vPetal.z);
  float depth = mix(0.7, 0.42, uOpenness);
  float throat = mix(0.3, 1.0, smoothstep(0.02, depth, vPetal.y));
  float back = mix(0.5, 1.0, smoothstep(0.0, 0.25, vPetal.y));
  return mix(1.0, mix(back, throat, inner), uOcclusion);
}
