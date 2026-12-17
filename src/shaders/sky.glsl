// Cielo de caracteres: noche estrellada que amanece cuando la flor se abre.
// Se calcula una vez por celda, así que su coste es mínimo también en móvil.
//
// Coordenadas p: y ∈ [0, 1] de abajo arriba, x ∈ [0, aspecto].

uniform float uAspect;
uniform float uTime;
uniform float uDawn;                  // 0 = noche, 1 = amanecer
uniform vec2 uFlower;                 // centro de la flor
uniform vec3 uTouch;                  // (x, y, intensidad)
uniform vec4 uRipples[RIPPLES];       // (x, y, edad, fuerza)
uniform vec3 uFireflies[FIREFLIES];   // (x, y, brillo)

vec3 srgb(float r, float g, float b) {
  return pow(vec3(r, g, b) / 255.0, vec3(2.2));
}

float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amplitude * valueNoise(p);
    p = p * 2.03 + 17.3;
    amplitude *= 0.5;
  }
  return sum / 0.9375;
}

// Azul noche arriba, malva y rosa a media altura, durazno en el horizonte.
vec3 dawnRamp(float h) {
  vec3 color = mix(srgb(70.0, 92.0, 168.0), srgb(150.0, 112.0, 182.0), smoothstep(0.1, 0.5, h));
  color = mix(color, srgb(232.0, 132.0, 150.0), smoothstep(0.42, 0.76, h));
  return mix(color, srgb(255.0, 188.0, 132.0), smoothstep(0.74, 1.0, h));
}

// Devuelve rgb = color del trazo, a = nivel de luz.
vec4 sky(vec2 uv, vec2 cell) {
  vec2 p = vec2(uv.x * uAspect, uv.y);

  // El dedo aparta las nubes y cada onda las empuja a su paso.
  vec2 away = p - uTouch.xy;
  float touch = exp(-dot(away, away) / 0.016) * uTouch.z;
  vec2 push = away * touch * 1.3;
  float wave = 0.0;
  for (int i = 0; i < RIPPLES; i++) {
    vec4 ripple = uRipples[i];
    if (ripple.w <= 0.0) continue;
    vec2 d = p - ripple.xy;
    float dist = length(d);
    float width = 0.022 + 0.03 * ripple.z;
    float ring = exp(-pow((dist - ripple.z * RIPPLE_SPEED) / width, 2.0));
    ring *= ripple.w * exp(-ripple.z * 1.25);
    wave += ring;
    push += d / max(dist, 0.01) * ring * 0.07;
  }

  // Nubes finas, estiradas en horizontal, que derivan muy despacio.
  vec2 q = p - push;
  float drift = uTime * 0.016;
  vec2 c = vec2(q.x * 1.7, q.y * 4.4);
  float warp = fbm(c * 0.8 + vec2(drift, -drift * 0.7));
  float n = fbm(c + vec2(warp * 1.6 - drift * 1.6, warp));
  float cloud = smoothstep(0.4, 0.76, n);

  float low = 1.0 - uv.y;
  float horizon = pow(low, 1.7);
  float level = cloud * (0.1 + 0.04 * low + uDawn * (0.05 + 0.32 * horizon)) + uDawn * horizon * 0.2;
  vec3 color = mix(mix(srgb(52.0, 72.0, 138.0), srgb(88.0, 108.0, 176.0), cloud),
                   dawnRamp(clamp(low + (n - 0.5) * 0.35, 0.0, 1.0)), uDawn);

  // Claridad detrás de la flor: crece con ella.
  vec2 f = p - uFlower;
  level += exp(-dot(f, f) / 0.075) * uDawn * (0.035 + 0.07 * cloud);

  // Estrellas: pocas celdas, cada una con su propio parpadeo.
  float seed = hash21(cell + 3.7);
  if (seed > 0.986) {
    float own = hash21(cell + 91.3);
    float twinkle = 0.5 + 0.5 * sin(uTime * (0.5 + 1.8 * own) + own * 60.0);
    float star = (0.13 + 0.42 * twinkle * own) * (1.0 - 0.85 * horizon * uDawn) * (1.0 - 0.35 * uDawn);
    if (star > level) {
      level = star;
      color = srgb(206.0, 220.0, 255.0);
    }
  }

  // Luz de las ondas y del dedo.
  float warm = clamp(wave * 1.1 + touch * 0.8, 0.0, 1.0);
  level += wave * 0.42 + touch * 0.16;
  color = mix(color, srgb(255.0, 214.0, 190.0), warm);

  // Luciérnagas: núcleo brillante y un halo tenue.
  float glow = 0.0;
  for (int i = 0; i < FIREFLIES; i++) {
    vec2 d = p - uFireflies[i].xy;
    float d2 = dot(d, d);
    glow += uFireflies[i].z * (0.8 * exp(-d2 / 0.00006) + 0.2 * exp(-d2 / 0.0009));
  }
  level += glow;
  color = mix(color, srgb(255.0, 214.0, 120.0), clamp(glow * 2.4, 0.0, 1.0));

  return vec4(color, clamp(level, 0.0, 0.92));
}
