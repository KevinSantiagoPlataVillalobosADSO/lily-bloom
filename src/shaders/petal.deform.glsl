// Deformación de un tépalo. position = (u, v, cara).
// La espina llega desde la CPU; aquí se levanta la superficie a su alrededor.

#define SPINE_POINTS 33

uniform vec4 uSpine[SPINE_POINTS]; // (radio, altura, theta, curvatura transversal)
uniform float uSegment;            // longitud de cada tramo de la espina
uniform float uWidth;              // semiancho máximo
uniform float uThickness;
uniform float uClaw;               // ancho relativo de la base
uniform vec3 uRelief;              // (surco central, abombado, recurvado del borde)
uniform vec2 uRuffle;              // (amplitud, fase)
uniform vec2 uSkew;                // (torsión, flexión lateral)

varying vec3 vPetal;

// Contorno lanceolado: base estrecha, máximo hacia la mitad, punta aguda.
float petalHalfWidth(float v) {
  float claw = mix(uClaw, 1.0, smoothstep(0.0, 0.48, v));
  float tip = pow(max(1.0 - pow(v, 3.0), 0.0), 0.92);
  return uWidth * claw * tip + 0.004;
}

vec3 petalSurface(float u, float v) {
  float x = clamp(v, 0.0, 1.0) * float(SPINE_POINTS - 1);
  float i = min(floor(x), float(SPINE_POINTS - 2));
  float f = x - i;
  vec4 a = uSpine[int(i)];
  vec4 b = uSpine[int(i) + 1];

  // Interpolación de Hermite: la espina queda suave entre muestras.
  vec2 ta = uSegment * vec2(sin(a.z), cos(a.z));
  vec2 tb = uSegment * vec2(sin(b.z), cos(b.z));
  float f2 = f * f;
  float f3 = f2 * f;
  vec2 c = (2.0 * f3 - 3.0 * f2 + 1.0) * a.xy + (f3 - 2.0 * f2 + f) * ta
         + (3.0 * f2 - 2.0 * f3) * b.xy + (f3 - f2) * tb;
  float theta = mix(a.z, b.z, f);
  float kappa = mix(a.w, b.w, f);

  // Sección transversal: arco de curvatura kappa.
  float w = petalHalfWidth(v);
  float s = u * w;
  float k = kappa * s;
  float lateral;
  float depth;
  if (abs(k) < 0.04) {
    lateral = s * (1.0 - k * k / 6.0);
    depth = s * k * 0.5;
  } else {
    lateral = s * sin(k) / k;
    depth = s * (1.0 - cos(k)) / k;
  }

  // Relieve botánico: nervio central hundido, mitades convexas, borde ondulado.
  float body = smoothstep(0.02, 0.2, v) * (1.0 - smoothstep(0.78, 1.0, v));
  float u2 = u * u;
  depth -= uRelief.x * exp(-u2 / 0.014) * body;
  depth += uRelief.y * 4.0 * u2 * (1.0 - u2) * body;
  depth -= uRelief.z * u2 * u2 * smoothstep(0.2, 0.7, v) * w / uWidth;

  float edge = u2 * abs(u);
  float phase = uRuffle.y + (u > 0.0 ? 0.0 : 2.1);
  float wave = sin(v * 17.0 + phase) + 0.45 * sin(v * 31.0 + phase * 1.7);
  depth += uRuffle.x * edge * wave * smoothstep(0.18, 0.45, v) * (1.0 - smoothstep(0.82, 1.0, v));

  // Asimetría natural: torsión y flexión lateral crecientes hacia la punta.
  float twist = uSkew.x * v * v;
  float ct = cos(twist);
  float st = sin(twist);
  float lat = lateral * ct - depth * st + uSkew.y * v * v;
  float dep = lateral * st + depth * ct;

  vec3 inward = vec3(-cos(theta), sin(theta), 0.0);
  return vec3(c, 0.0) + inward * dep + vec3(0.0, 0.0, lat);
}

void deformPetal(in vec3 param, out vec3 pos, out vec3 nrm) {
  float u = param.x;
  float v = param.y;
  float side = param.z;
  vec3 p = petalSurface(u, v);

  // Normal por diferencias finitas, siempre hacia el interior del dominio.
  float du = u > 0.0 ? -0.02 : 0.02;
  float dv = v > 0.5 ? -0.008 : 0.008;
  float vn = min(v, 0.985);
  vec3 pn = petalSurface(u, vn);
  vec3 su = (petalSurface(u + du, vn) - pn) / du;
  vec3 sv = (petalSurface(u, vn + dv) - pn) / dv;
  vec3 n = normalize(cross(su, sv));

  // Grosor: carnoso en el nervio y la base, nulo en el borde.
  float u2 = u * u;
  float thickness = uThickness * (1.0 - u2 * u2) * (1.0 + 0.9 * exp(-u2 / 0.02))
                  * mix(1.5, 0.45, smoothstep(0.0, 0.9, v));

  nrm = n * side;
  pos = p + nrm * thickness * 0.5;
  vPetal = param;
}
