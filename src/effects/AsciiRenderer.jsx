import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, EffectPass } from 'postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import { Color, HalfFloatType } from 'three';
import { AsciiPass } from './AsciiPass';
import { GlowEffect } from './GlowEffect';

const REST_INTERVAL = 1 / 32; // en reposo bastan ~30 fps
const BASE_ROWS = 108; // filas de caracteres en una pantalla apaisada
const MIN_GLYPH = 8; // píxeles físicos: por debajo el glifo deja de leerse

// Las sombras de la flor toman el color del cielo en cada momento.
const SHADOW = { night: new Color('#8494ad'), dawn: new Color('#bd9aa8') };

/**
 * Alto de celda en píxeles físicos. En vertical la flor ocupa menos alto, así
 * que se aumentan las filas para conservar el detalle.
 */
function cellHeightFor({ width, height }, dpr, density) {
  const portrait = Math.max(1, (0.8 * height) / Math.max(width, 1));
  const rows = BASE_ROWS * Math.pow(portrait, 0.7) * density;
  return Math.max(MIN_GLYPH / Math.max(density, 1), (height * dpr) / rows);
}

/**
 * Sustituye el render por defecto de R3F (prioridad 1) por la cadena:
 * escena → ASCII → resplandor → pantalla.
 */
export function AsciiRenderer({ controller, field, density, samples, viewMesh = false }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const elapsed = useRef(0);
  const dirty = useRef(true);
  const agitation = useRef({ previous: 0, value: 0 });

  const { composer, ascii, glow } = useMemo(() => {
    const composer = new EffectComposer(gl, { frameBufferType: HalfFloatType, depthBuffer: false });
    const ascii = new AsciiPass(scene, camera, field, { viewMesh });
    const glow = new GlowEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.35,
      luminanceSmoothing: 0.5,
      intensity: viewMesh ? 0 : 0.28,
      radius: 0.6,
      levels: 5,
    });
    const finish = new EffectPass(camera, glow);
    finish.dithering = true; // evita bandas en el halo sobre fondo negro
    composer.addPass(ascii);
    composer.addPass(finish);
    return { composer, ascii, glow };
  }, [gl, scene, camera, field, viewMesh]);

  useEffect(() => () => composer.dispose(), [composer]);

  useEffect(() => {
    ascii.configure(cellHeightFor(size, viewport.dpr, density), samples);
    dirty.current = true;
  }, [ascii, size, viewport.dpr, density, samples]);

  useEffect(() => {
    glow.pixelRatio = viewport.dpr;
    composer.setSize(size.width, size.height);
    dirty.current = true;
  }, [composer, glow, size, viewport.dpr]);

  useFrame(({ clock }, delta) => {
    elapsed.current += delta;

    // Control de consumo: con movimiento reducido solo se dibuja si algo
    // cambió; en reposo se limita la frecuencia de refresco.
    if (!controller.isAnimating && !field.active && !dirty.current) {
      if (controller.reducedMotion) return;
      if (elapsed.current < REST_INTERVAL) return;
    }

    // Los caracteres se agitan con la velocidad de apertura.
    const open = controller.tepals.reduce((sum, t) => sum + t.open + t.curl, 0) / 12;
    const speed = Math.abs(open - agitation.current.previous) / Math.max(elapsed.current, 1e-3);
    agitation.current.previous = open;
    agitation.current.value += (Math.min(speed * 2, 1) - agitation.current.value) * 0.08;

    const { uniforms } = ascii.asciiMaterial;
    uniforms.uTime.value = controller.reducedMotion ? 0 : clock.elapsedTime;
    uniforms.uShimmer.value = controller.reducedMotion ? 0 : 0.035 + 0.06 * agitation.current.value;
    uniforms.uVeil.value = controller.view.veil;
    uniforms.uDawn.value = controller.flower.dawn;
    const cells = ascii.cellMaterial.uniforms;
    cells.uTime.value = uniforms.uTime.value;
    cells.uDawn.value = controller.flower.dawn;
    cells.uShadowTint.value.lerpColors(SHADOW.night, SHADOW.dawn, controller.flower.dawn);

    composer.render(elapsed.current);
    if (controller.capture) {
      // Aún no se ha mostrado: en este mismo fotograma el lienzo se puede leer.
      const { uCell, uOffset } = uniforms;
      controller.capture({ source: gl.domElement, cell: uCell.value.clone(), offset: uOffset.value.clone() });
      controller.capture = null;
    }
    elapsed.current = 0;
    dirty.current = false;
  }, 1);

  return null;
}
