// Tubo sobre una Bézier cúbica. position = (ángulo, t, 0).

attribute vec3 aP0;
attribute vec3 aP1;
attribute vec3 aP2;
attribute vec3 aP3;
attribute vec3 aRadius; // (base, punta, ensanche final)

varying float vTubeT;

void deformTube(in vec3 param, out vec3 pos, out vec3 nrm) {
  float t = param.y;
  float s = 1.0 - t;
  vec3 center = s * s * s * aP0 + 3.0 * s * s * t * aP1 + 3.0 * s * t * t * aP2 + t * t * t * aP3;
  vec3 tangent = normalize(s * s * (aP1 - aP0) + 2.0 * s * t * (aP2 - aP1) + t * t * (aP3 - aP2));

  // Ninguna curva del modelo llega a ser paralela a X: marco estable.
  vec3 binormal = normalize(cross(tangent, vec3(1.0, 0.0, 0.0)));
  vec3 normalDir = cross(binormal, tangent);

  float radius = mix(aRadius.x, aRadius.y, t) + aRadius.z * smoothstep(0.82, 1.0, t);
  nrm = normalDir * cos(param.x) + binormal * sin(param.x);
  pos = center + nrm * radius;
  vTubeT = t;
}
