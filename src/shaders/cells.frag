// Paso 1 — Análisis. Un fragmento de salida por celda de la rejilla:
// promedia la escena 3D dentro de la celda, calcula su luminosidad y la
// compone sobre el cielo (sky.glsl, que se antepone a este archivo).
//
// Salida: rgb = color del trazo, a = nivel de luz [0, 1]

uniform sampler2D tScene;
uniform sampler2D tDepth;
uniform vec2 uGrid;     // columnas, filas
uniform float uNear;
uniform float uFar;
uniform float uExposure;
uniform float uGamma;
uniform float uGain;
uniform float uDepthCue;
uniform float uDetail;
uniform vec3 uShadowTint;
uniform vec3 uLightTint;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

float viewDistance(vec2 uv) {
  float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
  return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear));
}

void main() {
  ivec2 origin = ivec2(gl_FragCoord.xy) * ivec2(SUB_X, SUB_Y);
  vec4 sum = vec4(0.0);
  for (int y = 0; y < SUB_Y; y++) {
    for (int x = 0; x < SUB_X; x++) {
      sum += texelFetch(tScene, origin + ivec2(x, y), 0);
    }
  }
  vec4 average = sum / float(SUB_X * SUB_Y);

  // Curva de película suave: conserva detalle en las zonas más claras.
  vec3 color = 1.0 - exp(-average.rgb * uExposure);
  float luma = dot(color, LUMA);

  // Se comparan 12 muestras del entorno para dos realces que compensan la
  // baja resolución de la rejilla:
  //  · profundidad: una celda detrás de un borde cercano se oscurece, lo que
  //    separa pétalos superpuestos con un brillo parecido;
  //  · contraste local: nervios, pliegues y sombras se marcan más.
  vec2 uv = gl_FragCoord.xy / uGrid;
  float here = viewDistance(uv);
  float occluded = 0.0;
  vec2 surround = vec2(0.0); // (luminosidad acumulada, peso)
  for (int i = 0; i < 12; i++) {
    float angle = float(i) * 2.399963;
    float radius = 1.0 + 0.32 * float(i);
    vec2 offset = vec2(cos(angle) * 1.65, sin(angle)) * radius / uGrid;
    float closer = here - viewDistance(uv + offset);
    occluded += smoothstep(0.04, 0.5, closer) * (1.0 - 0.06 * float(i));

    vec4 near = texture2D(tScene, uv + offset * 1.3);
    surround += vec2(dot(1.0 - exp(-near.rgb * uExposure), LUMA), 1.0) * near.a;
  }
  float detail = surround.y > 2.0 ? luma - surround.x / surround.y : 0.0;
  // El realce nunca apaga del todo una celda: las sombras conservan textura.
  luma = max(luma + detail * uDetail * average.a, luma * 0.6);
  luma *= 1.0 - uDepthCue * min(occluded / 6.0, 1.0);

  // Reparto tonal: una gamma suave (no 1/2.2, que satura los pétalos en "@")
  // lleva las crestas a "#%@", las caras en penumbra a ";!+*" y la garganta
  // a ".,:".
  float level = pow(max(luma, 0.0), uGamma) * uGain;

  level = clamp(level, 0.0, 1.0);

  vec3 tint = color / max(max(color.r, max(color.g, color.b)), 1e-4);
  vec3 tone = mix(uShadowTint, uLightTint, smoothstep(0.1, 0.85, level)) * tint;

  // El cielo se apaga junto a la silueta: un margen oscuro separa la flor.
  vec4 backdrop = sky(uv, floor(gl_FragCoord.xy));
  backdrop.a *= (1.0 - average.a) * (1.0 - 0.9 * min(surround.y / 6.0, 1.0));

  float total = level + backdrop.a;
  vec3 ink = (tone * level + backdrop.rgb * backdrop.a) / max(total, 1e-4);
  gl_FragColor = vec4(ink, min(total, 1.0));
}
