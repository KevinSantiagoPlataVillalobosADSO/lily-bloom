// Paso 2 — Dibujo. Para cada píxel busca su celda, elige el glifo según la
// luminosidad y lo copia del atlas a escala 1:1 (nítido, sin interpolar).

uniform sampler2D tCells;
uniform sampler2D tAtlas;
uniform sampler2D tScene;
uniform vec2 uCell;        // tamaño de la celda en píxeles físicos
uniform vec2 uOffset;      // centra la rejilla en la pantalla
uniform float uGlyphs;     // número de glifos de la paleta
uniform float uTime;
uniform float uShimmer;    // cuánto titilan los caracteres
uniform float uVeil;       // 0 = negro, 1 = visible
uniform float uDawn;
uniform vec2 uResolution;
uniform vec3 uNight;       // fondo continuo bajo los caracteres
uniform vec3 uHorizon;     // su color en el horizonte, al amanecer

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

void main() {
#ifdef VIEW_MESH
  // Vista de inspección (?view=mesh): la escena 3D sin convertir.
  vec3 mesh = texelFetch(tScene, ivec2(gl_FragCoord.xy), 0).rgb;
  gl_FragColor = vec4((1.0 - exp(-mesh * 1.25)) * uVeil, 1.0);
#else
  ivec2 cellSize = ivec2(uCell);
  ivec2 pixel = ivec2(gl_FragCoord.xy + uOffset);
  ivec2 cell = pixel / cellSize;
  ivec2 local = pixel - cell * cellSize;

  vec4 data = texelFetch(tCells, cell, 0);
  float light = data.a;

  // Ruido temporal por celda: cada una cambia a su propio ritmo, de modo que
  // los caracteres se transforman incluso donde la luz varía despacio.
  float seed = hash(vec3(vec2(cell), 1.0));
  float tick = floor(uTime * (3.0 + 4.0 * seed) + seed * 40.0);
  float noise = hash(vec3(vec2(cell), mod(tick, 512.0))) - 0.5;
  float level = light + noise * uShimmer * smoothstep(0.02, 0.2, light);

  // La revelación afecta a la luminosidad: la flor emerge por caracteres.
  level *= uVeil;

  float index = clamp(floor(level * uGlyphs), 0.0, uGlyphs - 1.0);
  float ink = texelFetch(tAtlas, ivec2(int(index) * cellSize.x + local.x, local.y), 0).r;

  // El brillo del trazo acompaña al glifo y refuerza el volumen.
  float strength = mix(0.38, 1.12, smoothstep(0.05, 0.95, level));
  float low = 1.0 - gl_FragCoord.y / uResolution.y;
  vec3 ground = mix(uNight, uHorizon, low * low * low * uDawn * uVeil);
  gl_FragColor = vec4(ground + data.rgb * ink * strength, 1.0);
#endif
}
