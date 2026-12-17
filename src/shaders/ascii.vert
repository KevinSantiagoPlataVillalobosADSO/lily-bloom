// Triángulo a pantalla completa. Los fragment shaders trabajan con
// gl_FragCoord y texelFetch, así que no hace falta pasar coordenadas UV.
void main() {
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
